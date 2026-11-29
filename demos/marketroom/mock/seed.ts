// Seed content for the MarketRoom web demo. Everything here is invented sample data:
// the users are fictional, and the "news" sources are made-up outlets so nothing
// can be mistaken for a real publication.

export const DEMO_USER_ID = 1;

export type SeedUser = {
  id: number;
  email: string;
  username: string;
  name: string;
  bio?: string;
  portfolioEntryMode: "actual" | "percentage";
  holdingsPublic: boolean;
  tradesPublic: boolean;
};

export const USERS: SeedUser[] = [
  { id: 1, email: "demo@marketroom.app", username: "demo", name: "Demo Investor", portfolioEntryMode: "actual", holdingsPublic: true, tradesPublic: true },
  { id: 2, email: "priya@example.com", username: "priya_charts", name: "Priya Shah", portfolioEntryMode: "actual", holdingsPublic: true, tradesPublic: true },
  { id: 3, email: "tom@example.com", username: "tomvalue", name: "Tom Whitaker", portfolioEntryMode: "percentage", holdingsPublic: true, tradesPublic: false },
  { id: 4, email: "aisha@example.com", username: "aisha.macro", name: "Aisha Okafor", portfolioEntryMode: "percentage", holdingsPublic: true, tradesPublic: true },
  { id: 5, email: "leo@example.com", username: "leo_yolo", name: "Leo Martins", portfolioEntryMode: "actual", holdingsPublic: true, tradesPublic: true },
  { id: 6, email: "hannah@example.com", username: "hannahdividends", name: "Hannah Price", portfolioEntryMode: "actual", holdingsPublic: false, tradesPublic: false },
  { id: 7, email: "sam@example.com", username: "sam_semis", name: "Sam Chen", portfolioEntryMode: "actual", holdingsPublic: true, tradesPublic: true },
];

/** [follower, followee] */
export const FOLLOWS: [number, number][] = [
  [1, 2], [1, 4], [1, 7], [2, 1], [3, 1], [4, 1], [5, 1], [2, 7], [7, 2], [4, 3], [5, 7], [6, 4], [3, 4], [7, 1],
];

/** Transactions: [userId, symbol, side, qty, pricePerUnit, daysAgo] */
export const TRANSACTIONS: [number, string, "BUY" | "SELL", number, number, number][] = [
  [1, "AAPL", "BUY", 12, 0, 820],
  [1, "MSFT", "BUY", 6, 0, 700],
  [1, "NVDA", "BUY", 40, 0, 540],
  [1, "VUSA", "BUY", 60, 0, 480],
  [1, "AMZN", "BUY", 10, 0, 300],
  [1, "NVDA", "SELL", 10, 0, 120],
  [1, "JPM", "BUY", 8, 0, 90],
  [1, "LLY", "BUY", 2, 0, 35],
  [2, "NVDA", "BUY", 25, 0, 400],
  [2, "AMD", "BUY", 30, 0, 250],
  [2, "TSLA", "BUY", 8, 0, 60],
  [5, "PLTR", "BUY", 120, 0, 200],
  [5, "COIN", "BUY", 15, 0, 75],
  [5, "TSLA", "BUY", 20, 0, 18],
  [6, "KO", "BUY", 50, 0, 600],
  [6, "JNJ", "BUY", 20, 0, 500],
  [6, "PEP", "BUY", 15, 0, 400],
  [7, "NVDA", "BUY", 50, 0, 700],
  [7, "AMD", "BUY", 40, 0, 500],
  [7, "INTC", "BUY", 100, 0, 300],
  [7, "INTC", "SELL", 100, 0, 40],
];

/** Percentage-mode allocations: userId -> symbol -> % */
export const ALLOCATIONS: Record<number, Record<string, number>> = {
  3: { "BRK.B": 35, JPM: 20, KO: 15, XOM: 15, JNJ: 15 },
  4: { VWRL: 40, SPY: 25, GS: 15, V: 10, XOM: 10 },
};

export const TAGS = ["Analysis", "Charts", "Speculation", "Finance", "Tech", "Healthcare", "Meme"];

/** Posts: [userId, hoursAgo, title, body, tags, assetTags, likes] */
export const POSTS: [number, number, string, string, string[], string[], number][] = [
  [7, 2, "Data-centre capex is still the whole story for semis",
    "Every hyperscaler update this quarter has nudged capex guidance up again. Until that line flattens I don't see the demand side of NVDA/AMD cracking. The risk is supply catching up in 2027, not demand falling off a cliff next quarter.",
    ["Analysis", "Tech"], ["NVDA", "AMD"], 48],
  [2, 4, "AAPL sitting right on its 50-day — bounce or break?",
    "Third test of the 50-day moving average in a month. Volume has been drying up on each dip which I read as sellers getting exhausted. I've got a tight stop just under. Chart nerds, what are you seeing?",
    ["Charts"], ["AAPL"], 31],
  [4, 6, "Rate-cut pricing has moved a lot this week",
    "Futures now price roughly two cuts by mid-year, down from three a fortnight ago. Long-duration growth names felt it first. If you're heavy tech, worth checking how much of your return is really just rates.",
    ["Finance", "Analysis"], ["SPY", "QQQ"], 27],
  [5, 7, "PLTR to the moon (again) 🚀",
    "Not financial advice but I added more on the dip. Commercial revenue growth is the number that matters and it keeps accelerating. Valuation? Never heard of her.",
    ["Meme", "Speculation"], ["PLTR"], 19],
  [1, 9, "Trimmed NVDA, added a little LLY",
    "Took some profit on NVDA after it became 40% of my portfolio — position sizing matters more than conviction. Rotated a bit into LLY for some healthcare exposure. Still long both.",
    ["Analysis"], ["NVDA", "LLY"], 22],
  [3, 12, "Boring is beautiful: why I hold BRK.B",
    "No dividends, no drama, a mountain of cash and a business that compounds quietly. When the market gets expensive I'd rather own the company that is happy to wait.",
    ["Finance"], ["BRK.B"], 15],
  [7, 15, "INTC: finally sold",
    "Sold the last of my Intel. The foundry turnaround might work but I was tired of waiting. Rotated into AMD. Sometimes the best trade is admitting you're bored.",
    ["Tech"], ["INTC", "AMD"], 12],
  [2, 20, "TSLA ahead of deliveries",
    "Options are pricing a ~9% move on the delivery print. Historically the stock has moved more than implied about half the time. Small, defined-risk position only.",
    ["Speculation", "Charts"], ["TSLA"], 17],
  [6, 26, "Dividend season check-in",
    "KO and PEP both raised again. Dividend growth investing is slow but watching the income line climb every year is weirdly satisfying.",
    ["Finance"], ["KO", "PEP"], 9],
  [4, 30, "Energy is quietly outperforming",
    "XOM and CVX are both up on the quarter while everyone stares at AI names. Oil supply discipline plus buybacks is a decent combo.",
    ["Analysis"], ["XOM", "CVX"], 14],
  [5, 34, "Is COIN just a leveraged bet on crypto?",
    "Genuinely asking. Every time crypto moves 5% COIN moves 12%. Fine on the way up…",
    ["Speculation"], ["COIN"], 11],
  [1, 40, "First week using MarketRoom",
    "Linking my holdings to the news feed is the feature I didn't know I wanted. The daily debrief replaces about four newsletters for me.",
    ["Tech"], [], 25],
  [7, 46, "MSFT cloud growth deceleration is overblown",
    "Growth went from 'very high' to 'high'. The capacity constraints they keep mentioning suggest demand isn't the problem.",
    ["Analysis", "Tech"], ["MSFT"], 20],
  [2, 52, "GOOGL breaking out of a 6-month range",
    "Clean break above resistance on above-average volume. First target is the prior high. Invalidated on a close back inside the range.",
    ["Charts"], ["GOOGL"], 16],
  [3, 60, "Valuation reminder",
    "The S&P's forward P/E is in the top decile historically. That doesn't mean sell, it means expect lower returns from here and size accordingly.",
    ["Finance", "Analysis"], ["SPY"], 13],
  [4, 70, "Why I switched to percentage-mode tracking",
    "I care about allocation, not the absolute pound value. Tracking weights makes rebalancing decisions much clearer.",
    ["Finance"], ["VWRL"], 8],
  [5, 80, "AMZN at these levels is a gift",
    "AWS margins expanding, ads business enormous, retail finally profitable. What am I missing?",
    ["Analysis"], ["AMZN"], 10],
  [7, 96, "Healthcare GLP-1 trade isn't over",
    "LLY guidance raise shows demand still outstrips supply. Competition is coming but the market is huge.",
    ["Healthcare"], ["LLY"], 18],
  [2, 110, "META chart looks extended",
    "RSI over 75 on the weekly. Not shorting it, but not chasing either. Waiting for a pullback to the 20-week.",
    ["Charts"], ["META"], 12],
  [6, 130, "JNJ for the defensive bucket",
    "Not exciting, but in a drawdown this is what you want to own.",
    ["Healthcare", "Finance"], ["JNJ"], 6],
];

/** Post comments: [postIndex, userId, hoursAgoAfterPost, body, parentLocalIndex | null, likes] */
export const POST_COMMENTS: [number, number, number, string, number | null, number][] = [
  [0, 2, 1, "Agreed. The 2027 supply question is the one I keep coming back to.", null, 6],
  [0, 1, 1.5, "Do you think AMD closes the software gap in time?", null, 3],
  [0, 7, 1.8, "Closing, not closed. ROCm is a lot better than a year ago.", 1, 4],
  [1, 7, 0.5, "Volume divergence is a good spot. I'm watching the same level.", null, 2],
  [1, 5, 1, "Just buy it lol", null, 1],
  [2, 3, 2, "Most underrated post of the week. Duration risk is real.", null, 5],
  [3, 4, 1, "The commercial number is impressive, but the multiple prices in a lot.", null, 3],
  [3, 5, 2, "That's the point 😅", 0, 2],
  [4, 2, 1, "Smart trim. 40% in one name is a lot of single-stock risk.", null, 4],
  [4, 7, 2, "LLY is a good diversifier for a tech-heavy book.", null, 2],
  [5, 4, 3, "The cash pile is basically a free option on the next crash.", null, 3],
  [7, 1, 2, "Defined risk is the way. What strikes?", null, 1],
  [11, 2, 4, "Same! The personalised feed is great.", null, 3],
];

export type SeedArticle = {
  uuid: string;
  title: string;
  description: string;
  snippet: string;
  source: string;
  hoursAgo: number;
  tabs: ("markets" | "economy" | "politics" | "ai")[];
  industry: string;
  entities: { symbol: string; name: string; industry: string; sentimentScore: number }[];
  summary: string;
  keywords: string;
};

export const ARTICLES: SeedArticle[] = [
  {
    uuid: "mr-nvda-capex",
    title: "Chipmakers rally as cloud giants lift AI spending plans again",
    description: "Semiconductor stocks led the market higher after several large cloud providers raised their capital-expenditure outlooks for next year.",
    snippet: "Graphics-processor makers were the biggest gainers as investors priced in another year of heavy data-centre investment.",
    source: "The Ledger",
    hoursAgo: 1.5,
    tabs: ["markets", "ai"],
    industry: "Technology",
    keywords: "semiconductors, AI, capex, data centres",
    entities: [
      { symbol: "NVDA", name: "NVIDIA Corporation", industry: "Technology", sentimentScore: 0.62 },
      { symbol: "AMD", name: "Advanced Micro Devices, Inc.", industry: "Technology", sentimentScore: 0.41 },
    ],
    summary: "Chip stocks rose after major cloud providers signalled higher AI infrastructure spending for next year.\n\n• Data-centre capex guidance was raised across several hyperscalers, supporting demand expectations for GPUs.\n• NVIDIA and AMD led gains; analysts flagged supply capacity, not demand, as the main medium-term risk.\n• For holders: the move reinforces the AI-infrastructure trade, but concentration risk in semis remains high.",
  },
  {
    uuid: "mr-aapl-services",
    title: "Apple services revenue hits record as hardware sales steady",
    description: "Apple's services division posted its strongest quarter yet, offsetting a flat period for device sales.",
    snippet: "Subscriptions and the App Store drove the beat, while iPhone revenue was roughly unchanged year on year.",
    source: "Market Desk",
    hoursAgo: 3,
    tabs: ["markets"],
    industry: "Technology",
    keywords: "Apple, services, earnings",
    entities: [{ symbol: "AAPL", name: "Apple Inc.", industry: "Technology", sentimentScore: 0.38 }],
    summary: "Apple reported record services revenue while hardware sales were flat.\n\n• Services margins are well above hardware, so the mix shift supports overall profitability.\n• iPhone demand was stable; management pointed to an upgrade cycle later in the year.\n• For holders: earnings quality is improving even without strong unit growth.",
  },
  {
    uuid: "mr-fed-minutes",
    title: "Central bank minutes show officials split on pace of rate cuts",
    description: "Minutes from the latest policy meeting revealed a divide between members wanting to ease quickly and those worried about sticky inflation.",
    snippet: "Bond yields edged higher after the release as traders trimmed bets on an early cut.",
    source: "Capital Brief",
    hoursAgo: 5,
    tabs: ["economy", "markets"],
    industry: "Finance",
    keywords: "interest rates, central bank, inflation",
    entities: [
      { symbol: "SPY", name: "SPDR S&P 500 ETF Trust", industry: "Finance", sentimentScore: -0.12 },
      { symbol: "JPM", name: "JPMorgan Chase & Co.", industry: "Finance", sentimentScore: 0.08 },
    ],
    summary: "Policy-meeting minutes showed disagreement over how quickly to cut interest rates.\n\n• Some officials favour earlier cuts; others want more evidence inflation is falling.\n• Yields rose slightly and rate-cut expectations were pushed back.\n• For holders: rate-sensitive growth stocks may stay volatile; banks benefit from higher-for-longer rates.",
  },
  {
    uuid: "mr-msft-cloud",
    title: "Microsoft says cloud capacity, not demand, is limiting growth",
    description: "Executives told analysts that Azure growth would have been higher if more data-centre capacity had been available.",
    snippet: "The company reiterated plans to expand capacity aggressively through next year.",
    source: "The Ledger",
    hoursAgo: 8,
    tabs: ["ai", "markets"],
    industry: "Technology",
    keywords: "Microsoft, Azure, cloud, AI",
    entities: [{ symbol: "MSFT", name: "Microsoft Corporation", industry: "Technology", sentimentScore: 0.33 }],
    summary: "Microsoft said Azure growth is constrained by data-centre capacity rather than customer demand.\n\n• Capacity expansion should lift cloud growth once new sites come online.\n• Heavy spending weighs on near-term free cash flow.\n• For holders: the demand signal is positive; watch capex vs. margin trade-off.",
  },
  {
    uuid: "mr-tsla-deliveries",
    title: "Tesla deliveries preview: analysts brace for a wide range of outcomes",
    description: "Estimates for Tesla's quarterly deliveries vary unusually widely ahead of the company's update.",
    snippet: "Options markets imply a large move in the shares around the release.",
    source: "Market Desk",
    hoursAgo: 10,
    tabs: ["markets"],
    industry: "Consumer Cyclical",
    keywords: "Tesla, EVs, deliveries",
    entities: [{ symbol: "TSLA", name: "Tesla, Inc.", industry: "Consumer Cyclical", sentimentScore: -0.05 }],
    summary: "Analyst estimates for Tesla's deliveries are widely dispersed ahead of the update.\n\n• Price cuts have supported volumes but squeezed margins.\n• Options imply a sizeable move on the announcement.\n• For holders: expect volatility; position sizing matters more than direction here.",
  },
  {
    uuid: "mr-amzn-aws",
    title: "Amazon's cloud unit signs multi-year AI deal with large retailer",
    description: "AWS announced a multi-year agreement to supply AI infrastructure and services to a major retail chain.",
    snippet: "The deal is one of several recent enterprise wins for the cloud unit.",
    source: "Northbridge Business",
    hoursAgo: 12,
    tabs: ["ai"],
    industry: "Technology",
    keywords: "Amazon, AWS, AI, cloud",
    entities: [{ symbol: "AMZN", name: "Amazon.com, Inc.", industry: "Consumer Cyclical", sentimentScore: 0.44 }],
    summary: "AWS secured a multi-year AI infrastructure contract with a large retailer.\n\n• The win adds to a run of enterprise AI deals for Amazon's cloud unit.\n• AWS is Amazon's main profit driver, so cloud momentum matters for the whole group.\n• For holders: supportive for the cloud growth narrative.",
  },
  {
    uuid: "mr-lly-guidance",
    title: "Eli Lilly raises full-year guidance on weight-loss drug demand",
    description: "The drugmaker lifted its revenue outlook as demand for its GLP-1 treatments continued to exceed supply.",
    snippet: "New manufacturing capacity is expected to come online over the next year.",
    source: "Capital Brief",
    hoursAgo: 14,
    tabs: ["markets"],
    industry: "Healthcare",
    keywords: "Eli Lilly, GLP-1, healthcare",
    entities: [{ symbol: "LLY", name: "Eli Lilly and Company", industry: "Healthcare", sentimentScore: 0.57 }],
    summary: "Eli Lilly raised guidance on strong demand for its GLP-1 weight-loss medicines.\n\n• Demand still outstrips supply; capacity expansion is the key constraint.\n• Competitors are developing rival treatments, which could pressure pricing later.\n• For holders: fundamentals remain strong; valuation already assumes a lot of growth.",
  },
  {
    uuid: "mr-jpm-earnings",
    title: "Big banks beat estimates as trading desks have strong quarter",
    description: "Large US lenders reported better-than-expected profits, helped by elevated trading activity.",
    snippet: "Net interest income held up better than feared despite expectations of lower rates.",
    source: "Northbridge Business",
    hoursAgo: 18,
    tabs: ["markets", "economy"],
    industry: "Finance",
    keywords: "banks, earnings, trading",
    entities: [
      { symbol: "JPM", name: "JPMorgan Chase & Co.", industry: "Finance", sentimentScore: 0.46 },
      { symbol: "GS", name: "The Goldman Sachs Group, Inc.", industry: "Finance", sentimentScore: 0.39 },
      { symbol: "BAC", name: "Bank of America Corporation", industry: "Finance", sentimentScore: 0.21 },
    ],
    summary: "Major banks beat profit estimates on strong trading revenue.\n\n• Markets divisions benefited from higher volatility and client activity.\n• Net interest income was resilient.\n• For holders: bank earnings look solid; credit quality remains the main thing to watch.",
  },
  {
    uuid: "mr-inflation-print",
    title: "Inflation cools slightly but services prices remain sticky",
    description: "The latest consumer-price data showed headline inflation easing, while core services inflation stayed elevated.",
    snippet: "Economists said the mixed picture is unlikely to change the central bank's cautious stance.",
    source: "Capital Brief",
    hoursAgo: 22,
    tabs: ["economy"],
    industry: "Finance",
    keywords: "inflation, CPI, economy",
    entities: [{ symbol: "SPY", name: "SPDR S&P 500 ETF Trust", industry: "Finance", sentimentScore: 0.05 }],
    summary: "Headline inflation eased, but services inflation remained sticky.\n\n• Goods prices are falling; services such as rent and insurance are still rising.\n• Policymakers are likely to stay cautious on rate cuts.\n• For holders: no big shift in the macro picture; rate-sensitive sectors may stay range-bound.",
  },
  {
    uuid: "mr-trade-policy",
    title: "Lawmakers debate new tariffs on imported electronics components",
    description: "A proposal to raise tariffs on certain electronic components is under discussion, with industry groups warning of higher costs.",
    snippet: "Hardware makers with complex supply chains could be most affected.",
    source: "The Ledger",
    hoursAgo: 26,
    tabs: ["politics", "economy"],
    industry: "Technology",
    keywords: "tariffs, trade, supply chain",
    entities: [
      { symbol: "AAPL", name: "Apple Inc.", industry: "Technology", sentimentScore: -0.31 },
      { symbol: "NVDA", name: "NVIDIA Corporation", industry: "Technology", sentimentScore: -0.18 },
    ],
    summary: "A tariff proposal on imported electronic components is being debated.\n\n• Industry groups warn it would raise costs for hardware makers.\n• Companies with diversified supply chains are better placed.\n• For holders: headline risk for hardware-heavy names; the proposal is not yet law.",
  },
  {
    uuid: "mr-ai-regulation",
    title: "Regulators publish draft rules for high-risk AI systems",
    description: "A draft framework would require developers of certain AI systems to publish risk assessments and allow audits.",
    snippet: "Large technology firms said they support clear rules but warned against overly broad definitions.",
    source: "Northbridge Business",
    hoursAgo: 30,
    tabs: ["ai", "politics"],
    industry: "Technology",
    keywords: "AI regulation, policy",
    entities: [
      { symbol: "GOOGL", name: "Alphabet Inc. Class A", industry: "Technology", sentimentScore: -0.08 },
      { symbol: "MSFT", name: "Microsoft Corporation", industry: "Technology", sentimentScore: -0.04 },
      { symbol: "META", name: "Meta Platforms, Inc.", industry: "Technology", sentimentScore: -0.11 },
    ],
    summary: "Draft rules for high-risk AI systems would introduce risk assessments and audits.\n\n• Compliance costs are likely manageable for large firms but harder for start-ups.\n• Details on what counts as 'high-risk' are still being consulted on.\n• For holders: limited near-term financial impact; a regulatory overhang to monitor.",
  },
  {
    uuid: "mr-googl-search",
    title: "Alphabet shares climb as AI search features lift ad engagement",
    description: "Alphabet said new AI-powered search features are increasing user engagement without hurting advertising revenue.",
    snippet: "Investors had worried AI answers would cannibalise search ads.",
    source: "Market Desk",
    hoursAgo: 34,
    tabs: ["ai", "markets"],
    industry: "Technology",
    keywords: "Alphabet, search, advertising, AI",
    entities: [{ symbol: "GOOGL", name: "Alphabet Inc. Class A", industry: "Technology", sentimentScore: 0.48 }],
    summary: "Alphabet reported that AI search features are lifting engagement while ad revenue holds up.\n\n• Eases fears that AI answers would reduce ad clicks.\n• Cloud and YouTube also contributed to growth.\n• For holders: a key bear argument weakened; the shares re-rated higher.",
  },
  {
    uuid: "mr-oil-supply",
    title: "Oil steadies as producers signal output discipline",
    description: "Crude prices stabilised after major producers indicated they would keep supply targets unchanged.",
    snippet: "Energy shares outperformed the broader market over the week.",
    source: "Capital Brief",
    hoursAgo: 40,
    tabs: ["markets", "economy"],
    industry: "Energy",
    keywords: "oil, energy, OPEC",
    entities: [
      { symbol: "XOM", name: "Exxon Mobil Corporation", industry: "Energy", sentimentScore: 0.29 },
      { symbol: "CVX", name: "Chevron Corporation", industry: "Energy", sentimentScore: 0.26 },
    ],
    summary: "Oil prices steadied after producers signalled they will hold output targets.\n\n• Supply discipline supports prices and energy-company cash flows.\n• Energy stocks outperformed on the week.\n• For holders: energy can diversify a tech-heavy portfolio.",
  },
  {
    uuid: "mr-pltr-contract",
    title: "Palantir wins expanded government software contract",
    description: "The data-analytics firm secured a larger multi-year deal, adding to strong commercial momentum.",
    snippet: "Shares rose in early trading on the news.",
    source: "The Ledger",
    hoursAgo: 46,
    tabs: ["ai", "markets"],
    industry: "Technology",
    keywords: "Palantir, government, AI software",
    entities: [{ symbol: "PLTR", name: "Palantir Technologies Inc.", industry: "Technology", sentimentScore: 0.52 }],
    summary: "Palantir won an expanded multi-year government software contract.\n\n• Adds visibility to government revenue alongside fast commercial growth.\n• Valuation is high relative to peers.\n• For holders: positive news, but the stock is sensitive to sentiment swings.",
  },
  {
    uuid: "mr-intc-foundry",
    title: "Intel's foundry business reports narrower loss",
    description: "Intel said losses at its contract manufacturing unit narrowed, though the turnaround will take several more years.",
    snippet: "The company reiterated its process roadmap.",
    source: "Northbridge Business",
    hoursAgo: 52,
    tabs: ["markets"],
    industry: "Technology",
    keywords: "Intel, foundry, semiconductors",
    entities: [{ symbol: "INTC", name: "Intel Corporation", industry: "Technology", sentimentScore: 0.06 }],
    summary: "Intel's foundry losses narrowed, but the turnaround is long-dated.\n\n• Process roadmap reiterated; customer wins remain the key proof point.\n• Balance sheet constraints limit flexibility.\n• For holders: incremental improvement rather than a turning point.",
  },
  {
    uuid: "mr-consumer-spending",
    title: "Consumer spending holds up despite higher borrowing costs",
    description: "Retail sales rose modestly last month, suggesting households continue to spend even as credit costs remain elevated.",
    snippet: "Spending on services grew faster than goods.",
    source: "Capital Brief",
    hoursAgo: 58,
    tabs: ["economy"],
    industry: "Consumer Defensive",
    keywords: "consumer, retail sales, economy",
    entities: [
      { symbol: "AMZN", name: "Amazon.com, Inc.", industry: "Consumer Cyclical", sentimentScore: 0.18 },
      { symbol: "KO", name: "The Coca-Cola Company", industry: "Consumer Defensive", sentimentScore: 0.1 },
    ],
    summary: "Retail sales rose modestly, showing resilient consumer demand.\n\n• Services spending is outpacing goods.\n• Higher borrowing costs have not yet caused a sharp slowdown.\n• For holders: supportive for consumer names; reduces near-term recession fears.",
  },
  {
    uuid: "mr-coin-volumes",
    title: "Crypto exchange volumes jump as digital-asset prices rebound",
    description: "Trading volumes on major crypto platforms rose sharply alongside a rebound in digital-asset prices.",
    snippet: "Exchange operators' shares moved more than the underlying assets.",
    source: "Market Desk",
    hoursAgo: 64,
    tabs: ["markets"],
    industry: "Finance",
    keywords: "crypto, exchanges, Coinbase",
    entities: [{ symbol: "COIN", name: "Coinbase Global, Inc.", industry: "Finance", sentimentScore: 0.35 }],
    summary: "Crypto exchange volumes rose as digital-asset prices rebounded.\n\n• Exchange revenue is highly sensitive to trading activity.\n• Shares behave like a leveraged bet on crypto prices.\n• For holders: expect large swings in both directions.",
  },
  {
    uuid: "mr-meta-ads",
    title: "Meta's ad pricing rises as AI targeting improves conversions",
    description: "Meta reported higher average ad prices, crediting AI-driven targeting and measurement tools.",
    snippet: "Spending on AI infrastructure is set to increase again next year.",
    source: "The Ledger",
    hoursAgo: 72,
    tabs: ["ai", "markets"],
    industry: "Technology",
    keywords: "Meta, advertising, AI",
    entities: [{ symbol: "META", name: "Meta Platforms, Inc.", industry: "Technology", sentimentScore: 0.41 }],
    summary: "Meta said AI targeting is improving ad conversions and pricing.\n\n• Ad revenue growth remains strong.\n• Capex will increase further, weighing on free cash flow.\n• For holders: core business strong; watch spending discipline.",
  },
  {
    uuid: "mr-visa-volumes",
    title: "Card payment volumes grow steadily as travel spending stays strong",
    description: "Payment networks reported steady growth in transaction volumes, with cross-border travel a standout.",
    snippet: "Management struck a confident tone on consumer health.",
    source: "Northbridge Business",
    hoursAgo: 80,
    tabs: ["markets", "economy"],
    industry: "Finance",
    keywords: "payments, Visa, Mastercard",
    entities: [
      { symbol: "V", name: "Visa Inc.", industry: "Finance", sentimentScore: 0.32 },
      { symbol: "MA", name: "Mastercard Incorporated", industry: "Finance", sentimentScore: 0.3 },
    ],
    summary: "Payment networks reported steady volume growth led by cross-border travel.\n\n• Signals resilient consumer spending.\n• High-margin cross-border fees support profitability.\n• For holders: steady compounders with low sensitivity to rates.",
  },
  {
    uuid: "mr-index-etfs",
    title: "Record inflows into global index funds this quarter",
    description: "Low-cost index ETFs attracted record inflows as investors favoured diversified exposure.",
    snippet: "Global all-world funds were among the most popular choices.",
    source: "Capital Brief",
    hoursAgo: 90,
    tabs: ["markets"],
    industry: "Finance",
    keywords: "ETFs, index funds, inflows",
    entities: [
      { symbol: "VWRL", name: "Vanguard FTSE All-World UCITS ETF", industry: "Finance", sentimentScore: 0.22 },
      { symbol: "VUSA", name: "Vanguard S&P 500 UCITS ETF", industry: "Finance", sentimentScore: 0.2 },
    ],
    summary: "Index ETFs recorded record quarterly inflows.\n\n• Investors favour low-cost diversified exposure.\n• US large-cap concentration in global indices remains high.\n• For holders: index funds remain a sensible core; check overlap with single-stock positions.",
  },
];

export type SeedArticleComment = [string, number, number, string];
/** [articleUuid, userId, hoursAfterArticle, body] */
export const ARTICLE_COMMENTS: SeedArticleComment[] = [
  ["mr-nvda-capex", 7, 0.5, "This is the line item that matters for the whole semis complex."],
  ["mr-nvda-capex", 5, 1, "Calls printing 🚀"],
  ["mr-aapl-services", 2, 1, "Services mix shift is underappreciated."],
  ["mr-fed-minutes", 4, 1.5, "Two camps, one market. Expect choppy price action until the next print."],
];

export const FOLDERS: { id: number; name: string; icon: string }[] = [
  { id: 1, name: "AI & Semis", icon: "purple" },
  { id: 2, name: "Macro", icon: "blue" },
];

/** [articleUuid, folderIds, hoursAgo] */
export const SAVED_ARTICLES: [string, number[], number][] = [
  ["mr-nvda-capex", [1], 1],
  ["mr-msft-cloud", [1], 6],
  ["mr-fed-minutes", [2], 4],
  ["mr-lly-guidance", [], 10],
];

export const WATCHLIST = ["TSLA", "PLTR", "GOOGL"];
