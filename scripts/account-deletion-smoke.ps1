param([string]$Base = "http://localhost:5233")
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8

function Call($method, $path, $body = $null) {
  $req = @{ Method = $method; Uri = "$Base$path"; ContentType = 'application/json; charset=utf-8' }
  if ($script:token) { $req.Headers = @{ Authorization = "Bearer $script:token" } }
  if ($null -ne $body) { $req.Body = [Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Depth 10)) }
  try { Invoke-RestMethod @req } catch {
    $detail = $_.ErrorDetails.Message
    throw "$method $path -> $($_.Exception.Response.StatusCode.value__): $detail"
  }
}
function Expect($method, $path, $body, [int]$status) {
  try { Call $method $path $body | Out-Null; "FAIL expected $status from $method $path" } catch { if ("$_" -match "-> $status") { "PASS $status $method $path" } else { "FAIL $_" } }
}
function Check($name, $ok) { if ($ok) { "PASS $name" } else { "FAIL $name" } }

$id = [guid]::NewGuid().ToString('N').Substring(0, 8)
$email = "delete-$id@test.local"
$pw = 'Passw0rd!234'
$script:token = (Call POST /api/auth/register @{ email = $email; password = $pw; fullName = 'Owner'; tenantName = "Delete $id" }).accessToken
$sub = Call POST /api/tenant/subscriptions @{ duration = 'OneMonth' }
$me = Call GET /api/me
$biz = Call POST /api/businesses @{ name = 'Qahwet Al-Hara'; category = 'Cafe'; city = 'Nablus'; timeZoneId = 'Asia/Hebron'; defaultCurrency = 'ILS' }
$B = "/api/businesses/$($biz.id)"
Call PUT "$B/brand-profile" @{ dialect = 'Palestinian Arabic'; tone = 'friendly'; emojiLevel = 1 } | Out-Null
Call POST "$B/brand-terms" @{ term = 'cheap'; rule = 'Prohibited' } | Out-Null
$latte = Call POST "$B/products" @{ name = 'Pistachio latte'; price = 14; currency = 'ILS' }
$now = Get-Date
$offer = Call POST "$B/offers" @{ title = '20 percent off'; discountPercent = 20; startsAt = $now.ToString('o'); endsAt = $now.AddDays(10).ToString('o') }
Call POST "$B/knowledge-sources" @{ sourceType = 'Guidelines'; text = 'We roast our own beans in Nablus.' } | Out-Null
$account = Call POST "$B/social-accounts" @{ platformCode = 'instagram'; externalAccountId = "ig_$id"; handle = 'qahwet.alhara'; accessToken = 'fake-token' }
$camp = Call POST "$B/campaigns" @{ name = 'Launch'; objective = 'Orders'; goalStatement = 'Sell more pistachio lattes'; productIds = @($latte.id); offerIds = @($offer.id) }
Call POST "$B/campaigns/$($camp.id)/plans" | Out-Null
Call POST "$B/strategy-runs" @{ campaignId = $camp.id; windowDays = 7 } | Out-Null
$item = Call POST "$B/content-items" @{ campaignId = $camp.id; platformCode = 'instagram'; contentType = 'Post'; firstRevision = @{ text = 'New pistachio latte, 14 ILS!'; format = 'Text' } }
Call PATCH "$B/content-items/$($item.id)/status" @{ status = 'InReview' } | Out-Null
Call POST "$B/content-items/$($item.id)/reviews" @{ decision = 'Approved' } | Out-Null
try { Call POST "$B/content-items/$($item.id)/schedule" @{ socialAccountId = $account.id } | Out-Null } catch { "schedule: $_" }
$published = $false
foreach ($i in 1..15) { Start-Sleep 2; $c = Call GET "$B/content-items/$($item.id)"; if ($c.status.code -eq 'Published') { $published = $true; break } }
Check "post published (so publications and metrics exist)" $published
Call POST "$B/comments/sync" | Out-Null
Call POST "$B/comments/analyze" | Out-Null

# export
$tmp = Join-Path $PSScriptRoot "..\web\node_modules\.tmp\export-$id.json"
Invoke-WebRequest -Uri "$Base/api/me/export" -Headers @{ Authorization = "Bearer $script:token" } -OutFile $tmp
$export = Get-Content $tmp -Raw -Encoding UTF8 | ConvertFrom-Json
Check "export has the account email" ($export.account.email -eq $email)
Check "export has the business" (@($export.data.Businesses).Count -eq 1)
Check "export has the product" (@($export.data.Products).Count -eq 1)
Check "export has publications" (@($export.data.Publications).Count -ge 1)
Check "export has comments" (@($export.data.PostComments).Count -ge 1)
$raw = Get-Content $tmp -Raw
Check "export has no secrets" (($raw -notmatch 'CredentialRef') -and ($raw -notmatch 'PasswordHash') -and ($raw -notmatch 'fake-token'))
Remove-Item $tmp

# delete
Expect POST /api/me/delete @{ password = 'wrong-password' } 400
Expect POST /api/me/delete @{} 400
Call POST /api/me/delete @{ password = $pw } | Out-Null
"PASS owner deleted the account"
$script:token = $null
Expect POST /api/auth/login @{ email = $email; password = $pw } 401
$again = Call POST /api/auth/register @{ email = $email; password = $pw; fullName = 'Owner again'; tenantName = "Delete again $id" }
Check "same email can register again" ($null -ne $again.accessToken)
