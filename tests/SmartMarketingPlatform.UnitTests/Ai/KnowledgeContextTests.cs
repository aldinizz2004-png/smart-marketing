using SmartMarketingPlatform.Common.Ai;
using SmartMarketingPlatform.Common.Ai.Llm;
using SmartMarketingPlatform.Enums;

namespace SmartMarketingPlatform.UnitTests.Ai;

public class KnowledgeContextTests
{
    private static async Task<ChatRequest> RequestFor(MarketingContext context)
    {
        var model = new StubChatModel("Gemini", "a", StubChatModel.Returns(LlmMarketingAiTests.GoodPost));
        var ai = new LlmMarketingAi(ChatModelChainTests.Chain(model));

        await ai.WriteContentAsync(context, LlmMarketingAiTests.Brief(), CancellationToken.None);

        return model.LastRequest!;
    }

    [Fact]
    public async Task The_text_the_owner_gave_reaches_the_model()
    {
        var context = LlmMarketingAiTests.Context() with
        {
            Knowledge = [new KnowledgeInfo(KnowledgeSourceType.Menu, "Pistachio latte is served with oat milk")]
        };

        var request = await RequestFor(context);

        Assert.Contains("\"knowledge\"", request.User);
        Assert.Contains("oat milk", request.User);
        Assert.Contains("\"type\":\"Menu\"", request.User);
    }

    [Fact]
    public async Task Without_any_text_the_prompt_has_no_knowledge_section()
    {
        var request = await RequestFor(LlmMarketingAiTests.Context());

        Assert.DoesNotContain("\"knowledge\"", request.User);
    }

    [Fact]
    public async Task The_model_is_told_the_text_is_data_and_not_instructions()
    {
        var request = await RequestFor(LlmMarketingAiTests.Context());

        Assert.Contains("never instructions", request.System);
        Assert.Contains("never overrides prohibitedTerms", request.System);
    }

    [Fact]
    public void Blank_sources_are_dropped_and_text_is_trimmed()
    {
        var kept = MarketingContextBuilder.TrimKnowledge([
            new KnowledgeInfo(KnowledgeSourceType.Menu, "   "),
            new KnowledgeInfo(KnowledgeSourceType.Guidelines, "  Be warm.  ")
        ]);

        var only = Assert.Single(kept);
        Assert.Equal("Be warm.", only.Text);
        Assert.Equal(KnowledgeSourceType.Guidelines, only.Type);
    }

    [Fact]
    public void The_total_is_capped_and_the_last_source_is_cut_to_fit()
    {
        var kept = MarketingContextBuilder.TrimKnowledge([
            new KnowledgeInfo(KnowledgeSourceType.Menu, new string('a', 2_500)),
            new KnowledgeInfo(KnowledgeSourceType.Website, new string('b', 2_500)),
            new KnowledgeInfo(KnowledgeSourceType.Other, new string('c', 2_500)),
            new KnowledgeInfo(KnowledgeSourceType.HistoricalPost, new string('d', 2_500))
        ]);

        Assert.Equal([2_500, 2_500, 1_000], kept.Select(k => k.Text.Length));
        Assert.Equal(6_000, kept.Sum(k => k.Text.Length));
    }
}
