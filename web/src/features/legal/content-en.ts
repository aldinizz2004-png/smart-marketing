import { legalContact, type LegalContent } from './types'

const { email } = legalContact

export const legalEn: LegalContent = {
  privacy: {
    title: 'Privacy Policy',
    summary:
      'Smart Marketing helps shop owners write, schedule and publish social media content and answer their customers. This policy explains what data we collect to do that, why, who we share it with, and the choices you have.',
    sections: [
      {
        heading: 'Who we are',
        paragraphs: [
          `Smart Marketing ("we", "us") operates this website and app. For any privacy question or request, contact us at ${email}.`,
        ],
      },
      {
        heading: 'Data you give us',
        items: [
          'Account details: your name, email address and password. Passwords are stored only as a secure hash.',
          'Business details: business name, category, city, brand voice, colors, preferred and prohibited words, products, prices and images you upload.',
          'Team details: the names, email addresses and roles of people you invite to your workspace.',
          'Content you create or approve: posts, campaigns, replies and reports.',
          'Messages you send us, such as a demo request or a support email.',
        ],
      },
      {
        heading: 'Data from connected accounts',
        paragraphs: [
          'When you connect a Facebook Page, an Instagram business account or a WhatsApp Business number, we receive access through Meta under the permissions you approve. Depending on those permissions, we may receive:',
        ],
        items: [
          'Page and account identifiers, names and profile pictures.',
          'Access tokens that let us publish on your behalf. We store them encrypted and use them only for the actions you request.',
          'Comments on your posts and messages sent to your business, including the sender’s public name, so you can read and answer them here.',
          'Post insights such as reach, likes, comments and shares, to build your reports.',
          'Public posts from competitor accounts you choose to follow, to compare performance.',
        ],
      },
      {
        heading: 'Data collected automatically',
        items: [
          'A secure, http-only cookie that keeps you signed in. It is required for the app to work.',
          'Your language and theme choice, saved in your browser.',
          'Technical logs such as IP address, browser type, request times and errors, kept to secure and fix the service.',
        ],
        paragraphs: ['We do not use advertising cookies and we do not sell your data.'],
      },
      {
        heading: 'How we use your data',
        items: [
          'To run your account and workspace and the features you use.',
          'To generate post drafts, replies, plans and reports with AI, based on your business details.',
          'To publish posts and send replies when you, or an automation rule you set, approve them.',
          'To process payments for your plan and send account emails such as verification, password reset and reports.',
          'To keep the service secure, prevent abuse and fix problems.',
        ],
      },
      {
        heading: 'AI processing',
        paragraphs: [
          'To write drafts and suggestions, we send the relevant business details, products and comment text to AI providers (currently Google Gemini and Groq). We send only what a task needs. Under their API terms, these providers do not use this data to train their models.',
          'AI output can be wrong. Nothing is published without approval unless you turn on an automation rule that allows it.',
        ],
      },
      {
        heading: 'Who we share data with',
        paragraphs: ['We share data only with service providers that help us run Smart Marketing, and only as needed:'],
        items: [
          'Meta (Facebook, Instagram, WhatsApp) to publish content and receive comments, messages and insights.',
          'Our social publishing provider, which delivers posts to the platforms you connect.',
          'AI providers, as described above.',
          'Our hosting, email and payment providers. We do not store full card numbers.',
        ],
      },
      {
        heading: 'How long we keep data',
        paragraphs: [
          'We keep your data while your account is active. When you delete your account or ask us to, we delete your personal data and business content within 30 days, except where the law requires us to keep records such as invoices. Technical logs are kept for up to 90 days.',
        ],
      },
      {
        heading: 'Your rights',
        items: [
          'See and download the data we hold about you.',
          'Correct data that is wrong. Most of it can be edited in Settings.',
          'Delete your data. See the Data Deletion page.',
          'Disconnect a social account at any time from Settings, or remove our app from your Facebook settings.',
        ],
        paragraphs: [`To use any of these rights, email ${email}. We reply within 30 days.`],
      },
      {
        heading: 'Security',
        paragraphs: [
          'We use HTTPS, hashed passwords, encrypted tokens, role-based access inside each workspace and separation between workspaces. No system is perfectly secure; if a breach affects your data, we will tell you without undue delay.',
        ],
      },
      {
        heading: 'Children',
        paragraphs: ['Smart Marketing is a business tool and is not meant for anyone under 18.'],
      },
      {
        heading: 'Changes to this policy',
        paragraphs: [
          'If we change this policy, we will update the date at the top and tell account owners by email or in the app before significant changes take effect.',
        ],
      },
    ],
  },

  terms: {
    title: 'Terms of Service',
    summary:
      'These terms are the agreement between you and Smart Marketing when you use our website and app. By creating an account, you agree to them.',
    sections: [
      {
        heading: 'The service',
        paragraphs: [
          'Smart Marketing lets businesses manage their brand profile, generate social media content with AI, schedule and publish posts, answer comments and messages, follow competitors and view performance reports.',
        ],
      },
      {
        heading: 'Your account',
        items: [
          'You must be at least 18 and able to agree to these terms for yourself or the business you represent.',
          'Give accurate information and keep your password safe. You are responsible for activity in your account.',
          'Workspace owners are responsible for the people they invite and the roles they give them.',
        ],
      },
      {
        heading: 'Your content and connected accounts',
        items: [
          'You own the content you upload and the posts you publish. You give us permission to store and process it only to provide the service.',
          'You confirm you have the right to manage each social account you connect.',
          'You are responsible for what is published from your account. Review AI drafts before approving them. AI can make mistakes, including wrong prices, offers or claims.',
          'Your use of Facebook, Instagram and WhatsApp must also follow Meta’s terms and policies.',
        ],
      },
      {
        heading: 'Acceptable use',
        paragraphs: ['You must not use Smart Marketing to:'],
        items: [
          'Publish content that is illegal, misleading, hateful or infringes someone else’s rights.',
          'Send spam or unsolicited bulk messages.',
          'Access other workspaces, test our security without permission, or overload the service.',
          'Resell or copy the service without our written agreement.',
        ],
      },
      {
        heading: 'Plans, payments and trials',
        items: [
          'Paid plans are billed in advance for each billing period. Prices and plan limits are shown before you pay.',
          'A free trial, when offered, lasts for the stated period. At its end you can choose a paid plan; otherwise publishing features stop until you do.',
          'You can cancel at any time. Your plan stays active until the end of the paid period. Payments already made are not refunded unless the law requires it.',
          'We may change prices with at least 30 days’ notice. Changes apply from your next billing period.',
        ],
      },
      {
        heading: 'Availability',
        paragraphs: [
          'We work to keep the service available but do not guarantee it will be uninterrupted. Features that depend on Meta or other providers may stop working if those providers change or limit their services.',
        ],
      },
      {
        heading: 'Our intellectual property',
        paragraphs: [
          'The Smart Marketing software, name and logo belong to us. These terms do not give you any right to them beyond using the service.',
        ],
      },
      {
        heading: 'Liability',
        paragraphs: [
          'The service is provided "as is". To the extent the law allows, we are not liable for indirect losses such as lost profit or reputation, or for content published from your account. Our total liability is limited to the amount you paid us in the 12 months before the claim.',
        ],
      },
      {
        heading: 'Suspension and termination',
        paragraphs: [
          'You can delete your account at any time. We may suspend or close an account that breaks these terms, after a warning where reasonable. On termination, your data is handled as described in the Privacy Policy.',
        ],
      },
      {
        heading: 'Changes and governing law',
        paragraphs: [
          'We may update these terms and will give notice of significant changes before they take effect. These terms are governed by the laws applicable in Palestine.',
          `Questions about these terms: ${email}.`,
        ],
      },
    ],
  },

  dataDeletion: {
    title: 'Data Deletion',
    summary:
      'You can ask us to delete your data at any time. This page explains how, what is deleted, and how long it takes.',
    sections: [
      {
        heading: 'Delete your account and all its data',
        items: [
          `Send an email to ${email} from the email address on your account, with the subject "Delete my account".`,
          'Include the business name if you have more than one workspace.',
          'We confirm the request by email, then delete the data within 30 days and email you when it is done.',
        ],
      },
      {
        heading: 'Remove only a connected Facebook or Instagram account',
        items: [
          'In Smart Marketing, open Settings, then Accounts, and disconnect the account. We delete its access token right away.',
          'Or, on Facebook, open Settings & privacy, then Settings, then Business integrations, select Smart Marketing and remove it.',
        ],
        paragraphs: [
          'After removal, we stop receiving data from that account and delete the comments, messages and insights we received from it within 30 days.',
        ],
      },
      {
        heading: 'What we delete',
        items: [
          'Your profile and sign-in details.',
          'Business details, brand profile, products and uploaded images.',
          'Posts, campaigns, comments, messages, replies and reports.',
          'Access tokens for every connected social account.',
        ],
      },
      {
        heading: 'What we may keep',
        paragraphs: [
          'Invoices and payment records that the law requires us to keep, and technical logs for up to 90 days. Posts already published on Facebook or Instagram stay on those platforms; delete them there if you want them removed.',
        ],
      },
    ],
  },
}
