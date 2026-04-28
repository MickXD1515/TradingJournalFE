/**
 * AI Portfolio Advisor Service
 * Communicates with backend AI advisor endpoint
 */
import { api } from 'boot/axios';

export interface StockHolding {
  symbol: string;
  name: string;
  quantity: number;
  value: number;
  profit: number;
  currentPrice?: number;
  avgCost?: number;
}

export interface TimeframeRecommendation {
  symbol: string;
  timeframe: 'long-term' | 'short-term';
  reasoning: string;
  confidence: number; // 0-100
  riskLevel: 'low' | 'medium' | 'high';
}

export interface PortfolioHealth {
  diversificationScore: number; // 0-100
  concentrationRisk: string;
  recommendations: string[];
  riskAssessment: 'conservative' | 'moderate' | 'aggressive';
}

export interface AIInsights {
  timeframeRecommendations: TimeframeRecommendation[];
  portfolioHealth: PortfolioHealth;
  topPerformers: string[];
  underperformers: string[];
  overallAdvice: string;
}

// Backend API response interfaces
interface BackendTimeframeRecommendation {
  symbol: string;
  recommendation: 'LONG_TERM' | 'SHORT_TERM';
  reasoning: string;
  confidence: number;
}

interface BackendPortfolioHealth {
  diversificationScore: number;
  riskProfile: 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE';
  concentrationRisk: string;
  recommendations: string[];
}

interface BackendAIInsights {
  timeframeRecommendations: BackendTimeframeRecommendation[];
  portfolioHealth: BackendPortfolioHealth;
}

/**
 * Generate AI insights by calling backend AI advisor endpoint
 */
export async function generateAIInsights(holdings: StockHolding[]): Promise<AIInsights> {
  try {
    // Call backend AI advisor endpoint
    const response = await api.post('/ai-advisor/analyze', {
      holdings: holdings
    });

    const backendInsights: BackendAIInsights = response.data.data;

    // Transform backend response to frontend format
    const timeframeRecommendations: TimeframeRecommendation[] = backendInsights.timeframeRecommendations.map(rec => ({
      symbol: rec.symbol,
      timeframe: rec.recommendation === 'LONG_TERM' ? 'long-term' : 'short-term',
      reasoning: rec.reasoning,
      confidence: rec.confidence,
      riskLevel: rec.confidence >= 80 ? 'low' : rec.confidence >= 60 ? 'medium' : 'high'
    }));

    const portfolioHealth: PortfolioHealth = {
      diversificationScore: backendInsights.portfolioHealth.diversificationScore,
      concentrationRisk: backendInsights.portfolioHealth.concentrationRisk,
      recommendations: backendInsights.portfolioHealth.recommendations,
      riskAssessment: backendInsights.portfolioHealth.riskProfile.toLowerCase() as 'conservative' | 'moderate' | 'aggressive'
    };

    // Calculate top performers and underperformers
    const profitableStocks = holdings.filter(h => h.profit > 0);
    const losingStocks = holdings.filter(h => h.profit < 0);

    const topPerformers = profitableStocks
      .sort((a, b) => (b.profit / (b.value - b.profit)) - (a.profit / (a.value - a.profit)))
      .slice(0, 3)
      .map(h => h.symbol);

    const underperformers = losingStocks
      .sort((a, b) => (a.profit / (a.value - a.profit)) - (b.profit / (b.value - b.profit)))
      .slice(0, 3)
      .map(h => h.symbol);

    // Generate overall advice based on portfolio health
    const overallAdvice = generateOverallAdvice(portfolioHealth, profitableStocks.length, losingStocks.length);

    return {
      timeframeRecommendations,
      portfolioHealth,
      topPerformers,
      underperformers,
      overallAdvice
    };

  } catch (error) {
    console.error('Error calling AI advisor backend:', error);
    
    // Fallback to mock data if backend fails
    console.warn('Falling back to mock AI insights');
    return generateMockAIInsights(holdings);
  }
}

/**
 * Generate mock AI insights as fallback
 */
function generateMockAIInsights(holdings: StockHolding[]): AIInsights {
  const totalValue = holdings.reduce((sum, h) => sum + h.value, 0);
  const profitableStocks = holdings.filter(h => h.profit > 0);
  const losingStocks = holdings.filter(h => h.profit < 0);
  
  // Generate timeframe recommendations
  const timeframeRecommendations: TimeframeRecommendation[] = holdings.map(holding => {
    const profitPercentage = (holding.profit / (holding.value - holding.profit)) * 100;
    
    let timeframe: 'long-term' | 'short-term';
    let reasoning: string;
    let confidence: number;
    let riskLevel: 'low' | 'medium' | 'high';
    
    if (profitPercentage > 20) {
      timeframe = 'long-term';
      reasoning = `Strong performer with ${profitPercentage.toFixed(1)}% returns. Solid fundamentals suggest continued growth potential.`;
      confidence = 85 + Math.random() * 10;
      riskLevel = 'low';
    } else if (profitPercentage > 5) {
      timeframe = 'long-term';
      reasoning = `Moderate growth at ${profitPercentage.toFixed(1)}%. Consistent performance indicates stable investment.`;
      confidence = 70 + Math.random() * 15;
      riskLevel = 'medium';
    } else if (profitPercentage > -5) {
      timeframe = 'short-term';
      reasoning = `Neutral performance at ${profitPercentage.toFixed(1)}%. Monitor for breakout signals.`;
      confidence = 60 + Math.random() * 15;
      riskLevel = 'medium';
    } else {
      timeframe = 'short-term';
      reasoning = `Underperforming at ${profitPercentage.toFixed(1)}%. Consider cutting losses or waiting for recovery.`;
      confidence = 75 + Math.random() * 15;
      riskLevel = 'high';
    }
    
    return {
      symbol: holding.symbol,
      timeframe,
      reasoning,
      confidence: Math.min(95, confidence),
      riskLevel
    };
  });
  
  // Calculate portfolio health metrics
  const diversificationScore = calculateDiversificationScore(holdings);
  const concentrationRisk = analyzeConcentrationRisk(holdings, totalValue);
  const recommendations = generatePortfolioRecommendations(holdings, totalValue, diversificationScore);
  const riskAssessment = assessOverallRisk(holdings, profitableStocks.length, losingStocks.length);
  
  const portfolioHealth: PortfolioHealth = {
    diversificationScore,
    concentrationRisk,
    recommendations,
    riskAssessment
  };
  
  // Identify top and bottom performers
  const topPerformers = profitableStocks
    .sort((a, b) => (b.profit / (b.value - b.profit)) - (a.profit / (a.value - a.profit)))
    .slice(0, 3)
    .map(h => h.symbol);
  
  const underperformers = losingStocks
    .sort((a, b) => (a.profit / (a.value - a.profit)) - (b.profit / (b.value - b.profit)))
    .slice(0, 3)
    .map(h => h.symbol);
  
  // Generate overall advice
  const overallAdvice = generateOverallAdvice(portfolioHealth, profitableStocks.length, losingStocks.length);
  
  return {
    timeframeRecommendations,
    portfolioHealth,
    topPerformers,
    underperformers,
    overallAdvice
  };
}

/**
 * Calculate diversification score based on number of holdings and concentration
 */
function calculateDiversificationScore(holdings: StockHolding[]): number {
  if (holdings.length === 0) {
    return 0;
  }
  
  const holdingCount = holdings.length;
  const maxConcentration = Math.max(...holdings.map(h => h.value));
  const totalValue = holdings.reduce((sum, h) => sum + h.value, 0);
  const concentrationRatio = maxConcentration / totalValue;
  
  // Score based on number of holdings (max 40 points) and concentration (max 60 points)
  const holdingScore = Math.min(40, holdingCount * 4);
  const concentrationScore = concentrationRatio < 0.2 ? 60 : 
                            concentrationRatio < 0.3 ? 45 : 
                            concentrationRatio < 0.4 ? 30 : 15;
  
  return Math.round(holdingScore + concentrationScore);
}

/**
 * Analyze concentration risk in portfolio
 */
function analyzeConcentrationRisk(holdings: StockHolding[], totalValue: number): string {
  if (holdings.length === 0) {
    return 'No holdings to analyze.';
  }
  
  const topHolding = holdings.reduce((max: StockHolding | undefined, h) => {
    if (!max || h.value > max.value) {
      return h;
    }
    return max;
  }, undefined as StockHolding | undefined);
  
  if (!topHolding) {
    return 'Unable to analyze concentration risk.';
  }
  
  const topConcentration = (topHolding.value / totalValue) * 100;
  
  if (topConcentration > 40) {
    return `High concentration risk: ${topHolding.symbol} represents ${topConcentration.toFixed(1)}% of portfolio. Consider rebalancing.`;
  } else if (topConcentration > 25) {
    return `Moderate concentration: ${topHolding.symbol} represents ${topConcentration.toFixed(1)}% of portfolio. Monitor position size.`;
  } else {
    return `Well-diversified: No single position exceeds 25% of portfolio.`;
  }
}

/**
 * Generate portfolio recommendations based on analysis
 */
function generatePortfolioRecommendations(holdings: StockHolding[], totalValue: number, diversificationScore: number): string[] {
  const recommendations: string[] = [];
  
  if (diversificationScore < 50) {
    recommendations.push('Consider adding more diversified holdings to reduce concentration risk.');
  }
  
  if (holdings.length > 15) {
    recommendations.push('Portfolio may be over-diversified. Consider consolidating to focus on best performers.');
  }
  
  if (holdings.length < 5) {
    recommendations.push('Portfolio appears under-diversified. Consider adding 3-5 additional positions across different sectors.');
  }
  
  const losingPositions = holdings.filter(h => h.profit < 0).length;
  const losingRatio = losingPositions / holdings.length;
  
  if (losingRatio > 0.6) {
    recommendations.push('High percentage of losing positions. Consider reviewing investment thesis and cutting losses where appropriate.');
  }
  
  return recommendations;
}

/**
 * Assess overall portfolio risk level
 */
function assessOverallRisk(holdings: StockHolding[], profitableCount: number, losingCount: number): 'conservative' | 'moderate' | 'aggressive' {
  const totalPositions = holdings.length;
  const losingRatio = losingCount / totalPositions;
  const avgPositionSize = holdings.reduce((sum, h) => sum + h.value, 0) / totalPositions;
  
  if (losingRatio > 0.5 || avgPositionSize > 10000) {
    return 'aggressive';
  } else if (losingRatio > 0.3 || avgPositionSize > 5000) {
    return 'moderate';
  } else {
    return 'conservative';
  }
}

/**
 * Generate overall portfolio advice
 */
function generateOverallAdvice(health: PortfolioHealth, profitableCount: number, losingCount: number): string {
  if (health.diversificationScore > 70 && profitableCount > losingCount) {
    return 'Your portfolio shows strong diversification with solid performance. Continue current strategy while monitoring for over-concentration in top performers.';
  } else if (health.diversificationScore < 50) {
    return 'Portfolio needs rebalancing. Focus on diversification and consider reducing exposure to underperforming positions.';
  } else if (losingCount > profitableCount) {
    return 'Portfolio is currently underperforming. Review investment thesis and consider strategic rebalancing to improve risk-adjusted returns.';
  } else {
    return 'Portfolio shows mixed results. Focus on strengthening diversification and maintaining disciplined risk management.';
  }
}

// Stock Recommendations interfaces
export interface StockRecommendation {
  symbol: string;
  name: string;
  sector: string;
  reasoning: {
    growth: string;
    profit: string;
    customerBase: string;
    liquidity: string;
  };
  aiSummary: string;
}

/**
 * Get AI stock recommendations
 */
export async function getStockRecommendations(): Promise<StockRecommendation[]> {
  try {
    const response = await api.get('/ai-advisor/recommendations');
    return response.data.data;
  } catch (error) {
    console.error('Error fetching stock recommendations:', error);
    
    // Fallback to mock data if API fails
    console.warn('Falling back to mock stock recommendations');
    return getMockStockRecommendations();
  }
}

/**
 * Mock stock recommendations as fallback
 */
function getMockStockRecommendations(): StockRecommendation[] {
  return [
    {
      symbol: 'NVDA',
      name: 'NVIDIA Corporation',
      sector: 'Technology',
      reasoning: {
        growth: 'Exceptional YoY revenue growth of 126% driven by AI chip demand and data center expansion.',
        profit: 'Industry-leading gross margins of 73% due to competitive moat in GPU technology.',
        customerBase: 'Expanding rapidly into enterprise AI, cloud computing, and automotive markets.',
        liquidity: 'Strong cash position with $19.3B in cash and low debt-to-equity ratio of 0.13.'
      },
      aiSummary: 'Dominant AI infrastructure play with unparalleled growth trajectory.'
    },
    {
      symbol: 'TSLA',
      name: 'Tesla, Inc.',
      sector: 'Consumer Discretionary',
      reasoning: {
        growth: 'Steady revenue growth of 37% YoY as EV adoption accelerates globally.',
        profit: 'Improving margins with 17.6% gross margin as production scales efficiently.',
        customerBase: 'Growing global footprint with expansion into Europe and Asian markets.',
        liquidity: 'Solid balance sheet with $29B in cash and positive operating cash flow.'
      },
      aiSummary: 'EV market leader with autonomous driving potential and energy storage growth.'
    },
    {
      symbol: 'AMD',
      name: 'Advanced Micro Devices',
      sector: 'Technology',
      reasoning: {
        growth: 'Strong revenue growth of 42% YoY gaining market share in CPU and GPU markets.',
        profit: 'Expanding margins reaching 46% gross margin with improved product mix.',
        customerBase: 'Diversified customer base across data centers, gaming, and embedded systems.',
        liquidity: 'Healthy financial position with $5.8B cash and manageable debt levels.'
      },
      aiSummary: 'Strategic competitor to NVIDIA with strong growth in data center and AI markets.'
    },
    {
      symbol: 'PLTR',
      name: 'Palantir Technologies',
      sector: 'Technology',
      reasoning: {
        growth: 'Consistent revenue growth of 27% YoY driven by government and commercial contracts.',
        profit: 'Improving profitability with 81% gross margin and path to sustained profitability.',
        customerBase: 'Expanding commercial customer base with 300+ new customers added quarterly.',
        liquidity: 'Strong cash position with $3.1B in cash and minimal debt burden.'
      },
      aiSummary: 'AI-powered data analytics leader with expanding government and commercial adoption.'
    }
  ];
}
