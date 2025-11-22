#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

// Environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const discordWebhookUrl = process.env.DISCORD_WEBHOOK_URL;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Supabase credentials not found!');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function sendToDiscord(message) {
  if (!discordWebhookUrl) {
    console.log('❌ DISCORD_WEBHOOK_URL not set - skipping Discord notification');
    return;
  }

  try {
    await fetch(discordWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        content: message,
        username: 'AI Cost Monitor 🤖',
        avatar_url: 'https://em-content.zobj.net/source/microsoft/379/robot_1f916.png'
      })
    });
    console.log('✅ Discord notification sent');
  } catch (error) {
    console.error('❌ Failed to send Discord notification:', error.message);
  }
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', { 
    style: 'currency', 
    currency: 'USD',
    minimumFractionDigits: 4 
  }).format(amount);
}

async function monitorAICosts() {
  console.log('🤖 AI COST MONITORING -', new Date().toISOString());
  console.log('==========================================');

  let discordMessage = `## 🤖 AI Cost Monitoring Report\\n` +
                      `**Time:** ${new Date().toISOString()}\\n\\n`;

  try {
    // 1. Today's usage by provider
    const { data: todayUsage, error: todayError } = await supabase
      .from('ai_usage_costs')
      .select('provider, cost_usd, used_fallback')
      .gte('created_at', new Date().toISOString().split('T')[0])
      .order('created_at', { ascending: false });

    if (todayError) throw todayError;

    const todayStats = todayUsage?.reduce((acc, row) => {
      if (!acc[row.provider]) {
        acc[row.provider] = { requests: 0, total_cost: 0, fallbacks: 0 };
      }
      acc[row.provider].requests++;
      acc[row.provider].total_cost += parseFloat(row.cost_usd);
      if (row.used_fallback) acc[row.provider].fallbacks++;
      return acc;
    }, {});

    console.log('📊 TODAY\'S USAGE:');
    discordMessage += `### 📊 Today's Usage\\n`;
    
    if (todayStats) {
      Object.entries(todayStats).forEach(([provider, stats]) => {
        const percentage = (stats.requests / todayUsage.length * 100).toFixed(1);
        const fallbackRate = (stats.fallbacks / stats.requests * 100).toFixed(1);
        
        console.log(`   ${provider.toUpperCase()}: ${stats.requests} requests (${percentage}%) - ${formatCurrency(stats.total_cost)}`);
        console.log(`     Fallbacks: ${stats.fallbacks} (${fallbackRate}%)`);
        
        discordMessage += `- **${provider.toUpperCase()}**: ${stats.requests} requests (${percentage}%) - ${formatCurrency(stats.total_cost)}\\n`;
        discordMessage += `  Fallbacks: ${stats.fallbacks} (${fallbackRate}%)\\n`;
      });
    }

    // 2. Weekly savings estimate
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const { data: weeklyUsage, error: weeklyError } = await supabase
      .from('ai_usage_costs')
      .select('provider, cost_usd, created_at')
      .gte('created_at', oneWeekAgo.toISOString())
      .order('created_at', { ascending: false });

    if (weeklyError) throw weeklyError;

    const weeklyStats = weeklyUsage?.reduce((acc, row) => {
      if (!acc[row.provider]) {
        acc[row.provider] = { requests: 0, total_cost: 0 };
      }
      acc[row.provider].requests++;
      acc[row.provider].total_cost += parseFloat(row.cost_usd);
      return acc;
    }, {});

    console.log('\n📈 WEEKLY STATS (Last 7 days):');
    discordMessage += `\\n### 📈 Weekly Stats (Last 7 days)\\n`;
    
    if (weeklyStats) {
      Object.entries(weeklyStats).forEach(([provider, stats]) => {
        const percentage = (stats.requests / weeklyUsage.length * 100).toFixed(1);
        console.log(`   ${provider.toUpperCase()}: ${stats.requests} requests (${percentage}%) - ${formatCurrency(stats.total_cost)}`);
        discordMessage += `- **${provider.toUpperCase()}**: ${stats.requests} requests (${percentage}%) - ${formatCurrency(stats.total_cost)}\\n`;
      });

      // Calculate savings
      const openaiCost = weeklyStats.openai?.total_cost || 0;
      const deepseekCost = weeklyStats.deepseek?.total_cost || 0;
      const totalCost = openaiCost + deepseekCost;
      
      const estimatedOpenaiOnlyCost = totalCost * 1.25;
      const weeklySavings = estimatedOpenaiOnlyCost - totalCost;
      const savingsPercentage = (weeklySavings / estimatedOpenaiOnlyCost * 100).toFixed(1);

      console.log(`\n💰 WEEKLY SAVINGS ESTIMATE:`);
      console.log(`   Actual Cost: ${formatCurrency(totalCost)}`);
      console.log(`   OpenAI-Only Estimate: ${formatCurrency(estimatedOpenaiOnlyCost)}`);
      console.log(`   💸 Savings: ${formatCurrency(weeklySavings)} (${savingsPercentage}%)`);
      
      const monthlySavings = weeklySavings * 4;
      console.log(`   📅 Monthly Projection: ${formatCurrency(monthlySavings)} savings`);

      discordMessage += `\\n### 💰 Savings Estimate\\n`;
      discordMessage += `- **Actual Cost**: ${formatCurrency(totalCost)}\\n`;
      discordMessage += `- **OpenAI-Only Estimate**: ${formatCurrency(estimatedOpenaiOnlyCost)}\\n`;
      discordMessage += `- **💸 Weekly Savings**: ${formatCurrency(weeklySavings)} (${savingsPercentage}%)\\n`;
      discordMessage += `- **📅 Monthly Projection**: ${formatCurrency(monthlySavings)}\\n`;
    }

    // 3. Overall fallback rate
    const fallbackCount = todayUsage?.filter(row => row.used_fallback).length || 0;
    const fallbackRate = (fallbackCount / (todayUsage?.length || 1) * 100).toFixed(1);

    console.log(`\n🔄 OVERALL FALLBACK RATE: ${fallbackRate}% (${fallbackCount}/${todayUsage?.length || 0} requests)`);
    
    discordMessage += `\\n### 🔄 System Health\\n`;
    discordMessage += `- **Fallback Rate**: ${fallbackRate}% (${fallbackCount}/${todayUsage?.length || 0} requests)\\n`;

    if (parseFloat(fallbackRate) > 10) {
      console.log('   ⚠️  High fallback rate - check DeepSeek API health');
      discordMessage += `- **Status**: ⚠️ High fallback rate - check DeepSeek API\\n`;
    } else {
      console.log('   ✅ Fallback rate looks healthy');
      discordMessage += `- **Status**: ✅ Healthy\\n`;
    }

    // Send to Discord
    await sendToDiscord(discordMessage);

  } catch (error) {
    console.error('❌ Monitoring error:', error.message);
    await sendToDiscord(`## ❌ AI Monitoring Failed\\n**Error:** ${error.message}`);
  }

  console.log('==========================================\n');
}

// Run if called directly
monitorAICosts();