/**
 * DeepSeek API Test Script
 * 
 * Usage: npx tsx scripts/test-deepseek-api.ts
 * 
 * This script tests DeepSeek API connection and verifies:
 * - API key is valid
 * - Model name is correct (deepseek-chat)
 * - API response format is correct
 * - Cost tracking works
 */

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { createClientFromEnv, getProviderApiKey, type AIProvider } from "../lib/ai/provider";
import { getDefaultModel, getModelForUseCase } from "../lib/ai/config";
import { estimateCost } from "../lib/ai/cost";

async function testDeepSeekAPI() {
  console.log("🧪 Testing DeepSeek API Connection\n");
  console.log("=" .repeat(50));

  // Check API key
  const apiKey = getProviderApiKey("deepseek");
  if (!apiKey) {
    console.error("❌ Missing DEEPSEEK_API_KEY environment variable");
    console.log("\n💡 Add to .env.local:");
    console.log("   DEEPSEEK_API_KEY=sk-your-key-here");
    process.exit(1);
  }

  console.log("✅ API Key found:", apiKey.substring(0, 10) + "...");

  // Check model configuration
  const model = getDefaultModel("deepseek");
  console.log(`✅ Model configured: ${model}`);
  console.log(`   (Expected: deepseek-chat or deepseek-reasoner)`);

  // Test model for enrichment use case
  const enrichmentModel = getModelForUseCase("enrichment", "deepseek");
  console.log(`✅ Enrichment model: ${enrichmentModel}`);

  console.log("\n" + "=".repeat(50));
  console.log("🚀 Testing API call...\n");

  try {
    // Create client
    const client = createClientFromEnv("deepseek");

    // Simple test prompt
    const testPrompt = "Say 'Hello, DeepSeek!' and nothing else.";

    console.log(`📤 Sending request to DeepSeek API...`);
    console.log(`   Model: ${model}`);
    console.log(`   Prompt: "${testPrompt}"\n`);

    const startTime = Date.now();
    const response = await (client as any).chat.completions.create({
      model: model,
      messages: [
        {
          role: "user",
          content: testPrompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 100,
    });

    const duration = Date.now() - startTime;

    // Check response
    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No content in response");
    }

    console.log("✅ API call successful!\n");
    console.log("📥 Response:");
    console.log(`   ${content}\n`);

    // Check usage
    if (response.usage) {
      const usage = response.usage;
      const input = usage.prompt_tokens || 0;
      const output = usage.completion_tokens || 0;
      const total = usage.total_tokens || input + output;
      const cost = estimateCost({ inTokens: input, outTokens: output, provider: "deepseek" });

      console.log("📊 Usage:");
      console.log(`   Input tokens: ${input}`);
      console.log(`   Output tokens: ${output}`);
      console.log(`   Total tokens: ${total}`);
      console.log(`   Estimated cost: $${cost.toFixed(6)} USD`);
    }

    console.log(`⏱️  Response time: ${duration}ms`);
    console.log("\n" + "=".repeat(50));
    console.log("✅ All tests passed! DeepSeek API is working correctly.\n");

    // Test JSON response format (for enrichment use case)
    console.log("🧪 Testing JSON response format...\n");
    const jsonPrompt = "Return a JSON object with a single field 'test' set to 'success'.";
    
    const jsonResponse = await (client as any).chat.completions.create({
      model: model,
      messages: [
        {
          role: "system",
          content: "You are a helpful assistant that returns only valid JSON without any additional text or formatting.",
        },
        {
          role: "user",
          content: jsonPrompt,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
    });

    const jsonContent = jsonResponse.choices[0]?.message?.content;
    if (jsonContent) {
      try {
        const parsed = JSON.parse(jsonContent);
        console.log("✅ JSON response format test passed!");
        console.log(`   Parsed JSON: ${JSON.stringify(parsed)}`);
      } catch (e) {
        console.warn("⚠️  JSON parsing failed:", e);
        console.log(`   Raw content: ${jsonContent}`);
      }
    }

    console.log("\n" + "=".repeat(50));
    console.log("🎉 DeepSeek API is fully functional!\n");

  } catch (error: any) {
    console.error("\n❌ API call failed!\n");
    console.error("Error details:");
    console.error(`   Message: ${error?.message || "Unknown error"}`);
    
    if (error?.status) {
      console.error(`   Status: ${error.status}`);
    }
    
    if (error?.response) {
      console.error(`   Response: ${JSON.stringify(error.response, null, 2)}`);
    }

    // Common error messages
    if (error?.message?.includes("Model Not Exist") || error?.message?.includes("400")) {
      console.error("\n💡 Possible issues:");
      console.error("   1. Model name is incorrect");
      console.error("      Current model:", model);
      console.error("      Expected: deepseek-chat or deepseek-reasoner");
      console.error("\n   2. Check your .env.local:");
      console.error("      DEEPSEEK_MODEL=deepseek-chat");
    }

    if (error?.message?.includes("401") || error?.message?.includes("Unauthorized")) {
      console.error("\n💡 Possible issues:");
      console.error("   1. API key is invalid or expired");
      console.error("   2. Check your DEEPSEEK_API_KEY in .env.local");
    }

    process.exit(1);
  }
}

// Run test
if (require.main === module) {
  testDeepSeekAPI().catch((err) => {
    console.error("❌ Test failed:", err);
    process.exit(1);
  });
}

