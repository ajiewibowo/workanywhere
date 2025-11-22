#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

// Environment variables udah available karena di-run dari app directory
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Supabase credentials not found!');
  console.error('   Make sure script is running from Next.js app directory');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function monitorAICosts() {
  console.log('🤖 AI COST MONITORING -', new Date().toISOString());
  console.log('==========================================');

  try {
    // 1. Today's usage by provider
    const { data: todayUsage, error: todayError } = await supabase
      .from('ai_usage_costs')
      .select('provider, cost_usd')
      .gte('created_at', new Date().toISOString().split('T')[0])
      .order('created_at', { ascending: false });

    if (todayError) throw todayError;

    const todayStats = todayUsage?.reduce((acc, row) => {
      if (!acc[row.provider]) {
        acc[row.provider] = { requests: 0, total_cost: 0 };
      }
      acc[row.provider].requests++;
      acc[row.provider].total_cost += parseFloat(row.cost_usd);
      return acc;
    }, {});

    console.log('📊 TODAY\'S USAGE:');
    if (todayStats) {
      Object.entries(todayStats).forEach(([provider, stats]) => {
        const percentage = (stats.requests / todayUsage.length * 100).toFixed(1);
        console.log(`   ${provider.toUpperCase()}: ${stats.requests} requests (${percentage}%) - $${stats.total_cost.toFixed(4)}`);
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
    if (weeklyStats) {
      Object.entries(weeklyStats).forEach(([provider, stats]) => {
        const percentage = (stats.requests / weeklyUsage.length * 100).toFixed(1);
        console.log(`   ${provider.toUpperCase()}: ${stats.requests} requests (${percentage}%) - $${stats.total_cost.toFixed(4)}`);
      });

      // Calculate savings
      const openaiCost = weeklyStats.openai?.total_cost || 0;
      const deepseekCost = weeklyStats.deepseek?.total_cost || 0;
      const totalCost = openaiCost + deepseekCost;
      
      const estimatedOpenaiOnlyCost = totalCost * 1.25; // +25% more expensive
      const weeklySavings = estimatedOpenaiOnlyCost - totalCost;

      console.log(`\n💰 WEEKLY SAVINGS ESTIMATE:`);
      console.log(`   Actual Cost: $${totalCost.toFixed(4)}`);
      console.log(`   OpenAI-Only Estimate: $${estimatedOpenaiOnlyCost.toFixed(4)}`);
      console.log(`   💸 Savings: $${weeklySavings.toFixed(4)} (${(weeklySavings/estimatedOpenaiOnlyCost*100).toFixed(1)}%)`);
      
      const monthlySavings = weeklySavings * 4;
      console.log(`   📅 Monthly Projection: $${monthlySavings.toFixed(2)} savings`);
    }

    // 3. Fallback rate
    const { data: fallbackStats, error: fallbackError } = await supabase
      .from('ai_usage_costs')
      .select('provider, used_fallback')
      .gte('created_at', oneWeekAgo.toISOString());

    if (fallbackError) throw fallbackError;

    const fallbackCount = fallbackStats?.filter(row => row.used_fallback).length || 0;
    const fallbackRate = (fallbackCount / (fallbackStats?.length || 1) * 100).toFixed(1);

    console.log(`\n🔄 FALLBACK RATE: ${fallbackRate}% (${fallbackCount}/${fallbackStats?.length || 0} requests)`);

    if (parseFloat(fallbackRate) > 10) {
      console.log('   ⚠️  High fallback rate - check DeepSeek API health');
    } else {
      console.log('   ✅ Fallback rate looks healthy');
    }

  } catch (error) {
    console.error('❌ Monitoring error:', error.message);
  }

  console.log('==========================================\n');
}

// Run if called directly
monitorAICosts();