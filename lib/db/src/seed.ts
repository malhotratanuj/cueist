import { db } from "./index";
import {
  productsTable,
  branchesTable,
  conceptsTable,
  conceptLevelsTable,
  mcqsTable,
  badgesTable,
  resourcesTable,
  conceptResourcesTable,
} from "./schema";
import { sql } from "drizzle-orm";

async function seed() {
  console.log("Seeding cueist database...");

  await db.execute(sql`
    TRUNCATE TABLE concept_resources, user_badges, user_concept_progress,
      mcqs, concept_levels, concepts, badges, branches,
      resources, products, users RESTART IDENTITY CASCADE
  `);

  const [whatsapp] = await db
    .insert(productsTable)
    .values({
      name: "WhatsApp",
      description:
        "Explore how WhatsApp became the world's most-used messaging app through the lens of Product Management.",
      coverImage: null,
      tier: "free",
      status: "active",
    })
    .returning();

  console.log("Created product:", whatsapp.id);

  const branchDefs = [
    {
      name: "Product Frameworks",
      description: "Core PM frameworks and mental models",
      icon: "Layout",
      displayOrder: 0,
    },
    {
      name: "User Research",
      description: "Understanding users through data and empathy",
      icon: "Users",
      displayOrder: 1,
    },
    {
      name: "Metrics & Analytics",
      description: "Measuring what matters",
      icon: "BarChart2",
      displayOrder: 2,
    },
    {
      name: "Roadmap & Prioritisation",
      description: "Deciding what to build and when",
      icon: "Map",
      displayOrder: 3,
    },
    {
      name: "Product Strategy",
      description: "Long-term product thinking",
      icon: "Target",
      displayOrder: 4,
    },
    {
      name: "Go-To-Market",
      description: "Launching products successfully",
      icon: "Rocket",
      displayOrder: 5,
    },
  ];

  const branches = await db
    .insert(branchesTable)
    .values(branchDefs.map((b) => ({ ...b, productId: whatsapp.id })))
    .returning();

  console.log("Created branches:", branches.length);

  const [pfBranch, urBranch, maBranch, rpBranch, psBranch, gtmBranch] =
    branches;

  // 23 concepts: PF×4, UR×4, MA×4, RP×4, PS×4, GTM×3
  const conceptDefs: Array<{
    branchId: number;
    name: string;
    displayOrder: number;
  }> = [
    { branchId: pfBranch.id, name: "Product-Market Fit", displayOrder: 0 },
    { branchId: pfBranch.id, name: "Jobs-To-Be-Done", displayOrder: 1 },
    { branchId: pfBranch.id, name: "MVP", displayOrder: 2 },
    { branchId: pfBranch.id, name: "Network Effects", displayOrder: 3 },

    { branchId: urBranch.id, name: "User Personas", displayOrder: 0 },
    { branchId: urBranch.id, name: "Pain Points", displayOrder: 1 },
    { branchId: urBranch.id, name: "User Interviews", displayOrder: 2 },
    { branchId: urBranch.id, name: "User Story Mapping", displayOrder: 3 },

    { branchId: maBranch.id, name: "North Star Metric", displayOrder: 0 },
    { branchId: maBranch.id, name: "Pirate Metrics (AARRR)", displayOrder: 1 },
    { branchId: maBranch.id, name: "Retention", displayOrder: 2 },
    { branchId: maBranch.id, name: "A/B Testing", displayOrder: 3 },

    { branchId: rpBranch.id, name: "ICE Scoring", displayOrder: 0 },
    { branchId: rpBranch.id, name: "MoSCoW Method", displayOrder: 1 },
    { branchId: rpBranch.id, name: "OKRs", displayOrder: 2 },
    { branchId: rpBranch.id, name: "Now-Next-Later Roadmap", displayOrder: 3 },

    { branchId: psBranch.id, name: "Moats & Defensibility", displayOrder: 0 },
    { branchId: psBranch.id, name: "Platform Thinking", displayOrder: 1 },
    { branchId: psBranch.id, name: "Product Vision", displayOrder: 2 },
    { branchId: psBranch.id, name: "Competitive Analysis", displayOrder: 3 },

    { branchId: gtmBranch.id, name: "Distribution Strategy", displayOrder: 0 },
    { branchId: gtmBranch.id, name: "Viral Loops", displayOrder: 1 },
    { branchId: gtmBranch.id, name: "Product-Led Growth", displayOrder: 2 },
  ];

  const concepts = await db
    .insert(conceptsTable)
    .values(conceptDefs)
    .returning();

  console.log("Created concepts:", concepts.length);

  const conceptMap = Object.fromEntries(concepts.map((c) => [c.name, c.id]));

  const levelDefs: Array<{
    conceptName: string;
    levelNumber: number;
    analogy: string;
    bridge: string;
    formalDefinition: string;
    productExample: string;
    isNewAtThisLevel: boolean;
    pointsReward: number;
  }> = [
    // ── Product Frameworks ──────────────────────────────────────────────────
    {
      conceptName: "Product-Market Fit",
      levelNumber: 1,
      analogy:
        "Imagine you open a lemonade stand in the desert. Thirsty travellers queue before you've put up a sign. That pull — the market coming to you — is product-market fit.",
      bridge:
        "WhatsApp felt this pull in 2009 when early users started sharing the app link without being asked. The team couldn't add servers fast enough. That frantic, organic growth was their signal.",
      formalDefinition:
        "Product-market fit is the degree to which a product satisfies a strong market demand, evidenced by organic growth, low churn, and users who would be 'very disappointed' if the product disappeared.",
      productExample:
        "By 2013, WhatsApp had 200M users with almost zero marketing spend. Users in emerging markets were paying $0.99/year rather than SMS fees — a price pain so real the product sold itself.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },
    {
      conceptName: "Jobs-To-Be-Done",
      levelNumber: 1,
      analogy:
        "When someone buys a drill, they don't want a drill — they want a hole in the wall. People hire products to do a job. What's the job your product is hired for?",
      bridge:
        "WhatsApp was hired to do one job: send a free message to anyone in the world without paying SMS rates. Not for status updates, not for games — just that one job, done perfectly.",
      formalDefinition:
        "Jobs-To-Be-Done (JTBD) is a framework that focuses on the underlying motivation or 'job' a user is trying to accomplish when they use a product, rather than demographic characteristics.",
      productExample:
        "When WhatsApp launched voice calls in 2015, they were hired for a new job: free international calls. Users in India calling family abroad finally had a solution — the job was clear and the product delivered.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },
    {
      conceptName: "MVP",
      levelNumber: 1,
      analogy:
        "A skateboard is an MVP for a car. It solves the core problem (getting somewhere) without all the complexity. You learn from the skateboard before building the car.",
      bridge:
        "WhatsApp 1.0 was a status-update app — not even a messaging app. When Jan Koum noticed people were treating statuses like messages, he pivoted. That 'broken' v1 taught him what the real product should be.",
      formalDefinition:
        "A Minimum Viable Product (MVP) is the simplest version of a product that delivers enough value to attract early adopters and validate key assumptions with minimal build effort.",
      productExample:
        "WhatsApp's first version only showed your status (e.g. 'In a meeting'). It had no messaging. But it proved people wanted to share presence info with contacts — the insight that shaped the real product.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },
    {
      conceptName: "Network Effects",
      levelNumber: 1,
      analogy:
        "A phone is useless if you're the only person with one. Every new person who joins makes it more valuable for everyone else. That's a network effect — value compounds with users.",
      bridge:
        "WhatsApp is the textbook network effect story. Every time someone installed it and their contacts got prompted to join, the whole network became more valuable. This is why competitors couldn't catch up.",
      formalDefinition:
        "A network effect occurs when a product's value increases as more people use it. Direct network effects benefit the same user group; indirect effects benefit different groups through a platform.",
      productExample:
        "WhatsApp's end-to-end encryption in 2016 added value that grew with the network — the more people on WhatsApp, the more secure conversations you could have. Privacy became a network-scale feature.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },

    // ── User Research ────────────────────────────────────────────────────────
    {
      conceptName: "User Personas",
      levelNumber: 1,
      analogy:
        "Before writing a letter, you think about who's reading it — their age, vocabulary, what they care about. A persona is that mental model, formalised so your whole team shares it.",
      bridge:
        "WhatsApp's core persona in 2009 was 'The International Connector' — a first-gen immigrant paying $0.30/SMS to stay in touch with family. Every product decision served this person first.",
      formalDefinition:
        "A user persona is a semi-fictional representation of your ideal user based on real data about demographics, behaviour patterns, motivations, and goals, used to guide product decisions.",
      productExample:
        "WhatsApp's design decisions — no ads, no games, simple UI — all serve a persona who values privacy, reliability, and low data usage. Features that didn't serve this persona were rejected.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },
    {
      conceptName: "Pain Points",
      levelNumber: 1,
      analogy:
        "A stone in your shoe is a pain point. You'll stop, take off your shoe, and remove it — even in a hurry. Products that remove genuine pain points get used without needing to be marketed.",
      bridge:
        "The pain point WhatsApp solved was literal: international SMS costs were $0.25 per message. For a Pakistani student in London talking to their parents daily, that was $150/month. WhatsApp made it free.",
      formalDefinition:
        "Pain points are specific problems that customers experience in their daily lives or in relation to a product — friction, cost, inefficiency, or emotional frustration that creates demand for a solution.",
      productExample:
        "In 2012, WhatsApp added read receipts (the blue ticks). The pain point: anxiety about whether your message was seen. The solution caused its own pain — but addressing the original need was still correct.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },
    {
      conceptName: "User Interviews",
      levelNumber: 1,
      analogy:
        "Imagine asking someone why they bought a smoothie at 10am. They say 'breakfast'. But watching them make a thick shake one-handed while commuting teaches you the real answer: it keeps them full until lunch.",
      bridge:
        "Jan Koum spent time in Mountain View cafes watching immigrants use their phones. He didn't ask them to fill surveys — he watched the behaviour, noticed the SMS receipts, and heard their complaints directly.",
      formalDefinition:
        "User interviews are structured or semi-structured conversations with current or potential users designed to uncover needs, behaviours, pain points, and mental models that surveys or analytics cannot reveal.",
      productExample:
        "WhatsApp used community feedback to add the 'last seen' timestamp feature. Users in user calls kept asking 'Is my friend even online?' — the feature was a direct response to this explicit pain.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },
    {
      conceptName: "User Story Mapping",
      levelNumber: 1,
      analogy:
        "A story map is like a film storyboard. You lay out every scene (user action) left-to-right in order, then slice horizontally to see what's needed for each release — the top slice is your MVP.",
      bridge:
        "If WhatsApp had used a story map for v1, the top row would be: open app → find contact → send text → receive confirmation. Everything else — voice notes, status, groups — appears in lower slices.",
      formalDefinition:
        "User story mapping is a collaborative technique that arranges user stories along two axes: the user journey (left to right) and priority (top to bottom), helping teams see the full product while identifying MVP scope.",
      productExample:
        "When WhatsApp built Business accounts, a story map would show the merchant journey: set up profile → receive message → reply → send catalogue. The MVP only needed the first two rows to test value.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },

    // ── Metrics & Analytics ──────────────────────────────────────────────────
    {
      conceptName: "North Star Metric",
      levelNumber: 1,
      analogy:
        "A ship's navigator doesn't measure speed, wave height, and wind all at once. They pick one star to steer by. The North Star Metric is the one number that tells you if you're heading in the right direction.",
      bridge:
        "WhatsApp's North Star was 'Messages sent per day'. Not users, not revenue — messages. If messages were going up, people were genuinely communicating. Everything else was downstream of that.",
      formalDefinition:
        "The North Star Metric (NSM) is the single metric that best captures the core value a product delivers to its users. It aligns teams around what actually matters and predicts long-term success.",
      productExample:
        "When WhatsApp launched Business in 2018, the NSM had to shift. Business messages are different from personal messages. They tracked 'business conversations initiated' separately — keeping the metric honest.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },
    {
      conceptName: "Pirate Metrics (AARRR)",
      levelNumber: 1,
      analogy:
        "Think of a leaky bucket. Water (users) pours in at the top. AARRR maps every hole: Acquisition, Activation, Retention, Referral, Revenue. Find the biggest hole, plug it first.",
      bridge:
        "WhatsApp's AARRR: Acquisition (word of mouth from contacts), Activation (first message sent), Retention (daily messaging habit), Referral (sharing app links), Revenue (the $0.99 annual fee in early days).",
      formalDefinition:
        "AARRR (Pirate Metrics) is a framework by Dave McClure that maps the customer lifecycle across five stages: Acquisition, Activation, Retention, Referral, and Revenue — used to identify growth bottlenecks.",
      productExample:
        "WhatsApp's Retention was extraordinary — 70%+ of users active daily. But their Revenue stage was intentionally leaky (they removed the $0.99 fee). They optimised the bucket for Retention, not Revenue, to grow the network.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },
    {
      conceptName: "Retention",
      levelNumber: 1,
      analogy:
        "A gym sells memberships easily in January. Retention is about who's still there in March. The sticky product is the one you miss when you don't use it — not just the one you signed up for.",
      bridge:
        "WhatsApp's retention secret was habitual utility: your family group chat was there every morning. The product was woven into daily rituals — breakfast updates, school pick-up coordination, work groups.",
      formalDefinition:
        "Retention measures the percentage of users who continue using a product over a given time period. High retention indicates genuine value delivery; it's the foundation of sustainable growth.",
      productExample:
        "When WhatsApp introduced disappearing messages in 2021, some feared it would hurt retention by reducing archive value. Instead, it increased daily active use among privacy-conscious users — retention went up.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },
    {
      conceptName: "A/B Testing",
      levelNumber: 1,
      analogy:
        "Two shop windows, same product, different signs. You count who walks in through each door. A/B testing is that experiment applied to every design decision in your product — at scale.",
      bridge:
        "WhatsApp tested the blue double-tick (read receipt) rollout by enabling it for a subset of users first. They measured message reply rates and session length before committing to a global release.",
      formalDefinition:
        "A/B testing (split testing) is a controlled experiment in which two variants of a feature are shown to different user segments simultaneously, with statistical analysis determining which variant performs better.",
      productExample:
        "Meta ran A/B tests on WhatsApp's notification copy for the Business API launch — testing 'You have a message from [Brand]' vs '[Brand] sent you a message' to optimise open rates across 12 markets.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },

    // ── Roadmap & Prioritisation ─────────────────────────────────────────────
    {
      conceptName: "ICE Scoring",
      levelNumber: 1,
      analogy:
        "You have 10 tasks. Rather than agonising over each one, you score them on three dimensions: how much Impact will it have? How Confident are you? How Easy is it? Multiply the scores. Work top-down.",
      bridge:
        "WhatsApp uses a version of ICE to triage feature requests. Voice messages scored: high Impact (solves async audio need), high Confidence (huge demand in LATAM), moderate Ease. It shipped in 2013.",
      formalDefinition:
        "ICE Scoring is a prioritisation framework where each initiative is scored on Impact (potential value), Confidence (certainty of that value), and Ease (effort to build), then ranked by the product of all three.",
      productExample:
        "WhatsApp's Status feature (Snapchat-like 24h stories) had high Impact, moderate Confidence, and high Ease (they could reuse existing architecture). ICE logic would put it in the top tier — and it shipped in 2017.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },
    {
      conceptName: "MoSCoW Method",
      levelNumber: 1,
      analogy:
        "On a road trip, you Must have fuel, Should have music, Could have snacks, Won't need a full car service. MoSCoW forces brutal honesty about what truly cannot be cut versus what would just be nice.",
      bridge:
        "For WhatsApp's initial launch: Must have (send text message), Should have (delivery confirmation), Could have (group chat), Won't have (video calling). Simple. Focused. Shipped in weeks.",
      formalDefinition:
        "MoSCoW is a prioritisation technique that categorises requirements as Must Have (non-negotiable), Should Have (high value), Could Have (nice-to-have), and Won't Have (out of scope for now).",
      productExample:
        "When WhatsApp built end-to-end encryption with Signal Protocol, their MoSCoW: Must (encrypt 1-to-1 messages), Should (encrypt group messages), Could (encrypt calls), Won't (encrypt iCloud backup — still controversial).",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },
    {
      conceptName: "OKRs",
      levelNumber: 1,
      analogy:
        "OKRs are like a GPS that also tells you what good driving looks like. The Objective is your destination. Key Results are the turn-by-turn signals that tell you whether you're on track.",
      bridge:
        "A WhatsApp-style OKR: Objective — 'Make WhatsApp the default communication layer for businesses'. Key Results: 1M business accounts active, 90% message open rate within 24h, NPS of 60+.",
      formalDefinition:
        "OKRs (Objectives and Key Results) is a goal-setting framework where qualitative Objectives define direction and measurable Key Results track progress, set at company, team, and individual levels.",
      productExample:
        "WhatsApp Business API's growth was driven by Meta OKRs around monetising WhatsApp. The KR of '100K businesses paying for API access' focused the team on enterprise onboarding — changing what got built.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },
    {
      conceptName: "Now-Next-Later Roadmap",
      levelNumber: 1,
      analogy:
        "A Now-Next-Later roadmap is like a kitchen whiteboard: what's cooking today, what goes in the oven next, and what's still a recipe idea. It signals direction without over-committing to dates.",
      bridge:
        "WhatsApp's post-acquisition roadmap worked like this: Now (encrypt messages), Next (build WhatsApp Business), Later (payments infrastructure). Each phase built on the previous without a rigid timeline.",
      formalDefinition:
        "A Now-Next-Later roadmap communicates product direction across three time horizons — current work (Now), upcoming priorities (Next), and future possibilities (Later) — without locking in specific dates.",
      productExample:
        "WhatsApp's 2022 product state: Now (Communities feature launch), Next (enhanced business messaging), Later (in-app commerce). This format let them communicate strategy to stakeholders without false precision.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },

    // ── Product Strategy ─────────────────────────────────────────────────────
    {
      conceptName: "Moats & Defensibility",
      levelNumber: 1,
      analogy:
        "A moat protects a castle. Your product's moat is what makes it hard for competitors to copy or displace you — data, switching costs, network effects, brand trust, or regulation.",
      bridge:
        "WhatsApp has three overlapping moats: network effects (your contacts are all there), data network (conversation history and contacts), and switching costs (the social cost of asking people to switch apps).",
      formalDefinition:
        "A competitive moat (or defensible advantage) is a durable structural advantage that protects a business from competitors — including network effects, switching costs, scale economies, IP, and brand.",
      productExample:
        "When Telegram launched with features WhatsApp didn't have (large groups, bots, channels), they couldn't dislodge WhatsApp in most markets. The moat wasn't features — it was 'everyone I know is already here'.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },
    {
      conceptName: "Platform Thinking",
      levelNumber: 1,
      analogy:
        "A shopping mall doesn't sell products — it provides a platform where sellers and buyers meet. Platform thinking is building the space where others create value, not just building the products yourself.",
      bridge:
        "WhatsApp's shift to a platform: WhatsApp Business API lets companies build on top of WhatsApp's messaging infrastructure. Meta becomes the mall owner, businesses are the tenants, users shop freely.",
      formalDefinition:
        "Platform thinking is a product strategy that creates value by facilitating interactions between two or more distinct user groups, enabling network effects and ecosystem value that single-sided products cannot achieve.",
      productExample:
        "WhatsApp Payments (launched in India) turned the platform into a financial layer. Merchants, banks, and consumers all interact via WhatsApp — Meta captures value without owning the money movement.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },
    {
      conceptName: "Product Vision",
      levelNumber: 1,
      analogy:
        "A lighthouse doesn't tell you how to sail — it tells you where you're going. A product vision is a magnetic, inspiring picture of the future your product is helping create. It guides decisions without prescribing them.",
      bridge:
        "WhatsApp's implicit vision: 'A world where anyone can communicate with anyone else, instantly and freely, regardless of device, carrier, or geography.' Every feature decision points back to this.",
      formalDefinition:
        "A product vision is a concise, inspiring statement that describes the long-term purpose and desired future state a product is working toward — guiding strategy without specifying tactics.",
      productExample:
        "When Facebook acquired WhatsApp for $19B in 2014, the vision alignment was explicit: Zuckerberg said WhatsApp shared his vision of 'connecting everyone in the world'. The vision survived the acquisition intact.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },
    {
      conceptName: "Competitive Analysis",
      levelNumber: 1,
      analogy:
        "Before opening a restaurant, you eat at every nearby competitor. You note prices, portions, and atmosphere. Competitive analysis is that dinner — systematic, honest, and focused on gaps you can exploit.",
      bridge:
        "WhatsApp's team tracked iMessage, BBM, and SMS usage patterns carefully. They saw BBM's closed ecosystem and iMessage's Apple-only constraint as gaps — being cross-platform was their deliberate competitive counter-move.",
      formalDefinition:
        "Competitive analysis is a structured evaluation of competitors' products, strategies, strengths, and weaknesses, used to identify market gaps, differentiation opportunities, and threats to your own product.",
      productExample:
        "When Telegram launched end-to-end encryption before WhatsApp, the analysis forced WhatsApp to prioritise Signal Protocol integration in 2016 — a feature they might have delayed otherwise. Competitive pressure accelerated quality.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },

    // ── Go-To-Market ─────────────────────────────────────────────────────────
    {
      conceptName: "Distribution Strategy",
      levelNumber: 1,
      analogy:
        "The best product without distribution is a tree falling in an empty forest. Distribution is your plan for how your product reaches the people who need it — channels, partnerships, and mechanisms that create reach.",
      bridge:
        "WhatsApp's distribution strategy: none. Intentionally. They relied entirely on contacts pulling each other in. But this organic pull required being available on every mobile OS from day one — a deliberate distribution choice.",
      formalDefinition:
        "Distribution strategy defines how a product reaches its target users — through direct channels, partnerships, viral mechanics, app stores, sales teams, or SEO — and is as important as the product itself.",
      productExample:
        "WhatsApp launching on Android early (2010) was a distribution strategy call. BlackBerry and Nokia users were the early adopters in emerging markets. Meeting them on their platform was the key to early traction.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },
    {
      conceptName: "Viral Loops",
      levelNumber: 1,
      analogy:
        "A viral loop is like a chain letter that actually works. You use a product, the product's value requires you to invite others, those others invite more, and the loop keeps turning on its own.",
      bridge:
        "WhatsApp's viral loop: you install WhatsApp, your phone shows which contacts are already there, you message them, they see you're available and reply, they tell others. The product's core mechanic drove its own growth.",
      formalDefinition:
        "A viral loop is a product mechanism that converts existing users into recruiters of new users as a natural byproduct of using the product, creating self-sustaining growth with a viral coefficient above 1.",
      productExample:
        "WhatsApp's 'Invite Friends' prompt appeared after your 5th conversation. By that point you were hooked. The timing was intentional — invite when users are activated, not when they're still evaluating. Viral coefficient: >1 for years.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },
    {
      conceptName: "Product-Led Growth",
      levelNumber: 1,
      analogy:
        "Instead of a salesperson knocking on your door, the product itself opens the door, walks you in, shows you around, and makes you want to stay. PLG means the product is the sales team.",
      bridge:
        "WhatsApp is a PLG case study before the term existed. There was no sales team, no marketing budget, no enterprise contracts. The product acquired, activated, and retained users entirely through its own mechanics.",
      formalDefinition:
        "Product-Led Growth (PLG) is a go-to-market strategy where the product itself is the primary driver of acquisition, conversion, expansion, and retention — reducing reliance on sales and marketing teams.",
      productExample:
        "WhatsApp Business followed the same PLG model: businesses discovered it because their customers were already on WhatsApp. The product pulled businesses in, not the other way around. Zero cold outreach required.",
      isNewAtThisLevel: true,
      pointsReward: 15,
    },

    // ════════════════════════════════════════════════════════════════════════
    // LEVEL 2 — deeper dives for all 23 concepts
    // ════════════════════════════════════════════════════════════════════════

    // ── Product Frameworks L2 ───────────────────────────────────────────────
    {
      conceptName: "Product-Market Fit",
      levelNumber: 2,
      analogy:
        "PMF isn't a destination — it's more like surfing. You catch the wave (initial fit), but you have to keep adjusting your balance as the wave changes shape. Losing your board doesn't mean the ocean is gone; it means you need to paddle back.",
      bridge:
        "WhatsApp almost lost PMF when Facebook acquired it in 2014. Long-term users feared ads would arrive. Retention dipped briefly. The team had to reaffirm the promise of no ads, no games — recapturing the fit they'd earned.",
      formalDefinition:
        "PMF is dynamic, not static. As markets evolve — new competitors, regulation, technology shifts — a product must continuously re-earn fit. Retention curves that flatten (instead of declining) are the gold standard of sustained PMF.",
      productExample:
        "WhatsApp's end-to-end encryption in 2016 was a PMF-preservation move. Privacy concerns were eroding trust. By implementing Signal Protocol before any competitor, WhatsApp reinforced fit with its core users — especially in high-risk markets.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },
    {
      conceptName: "Jobs-To-Be-Done",
      levelNumber: 2,
      analogy:
        "JTBD has two layers: the functional job (get from A to B) and the emotional job (feel safe, feel connected, feel in control). The best products nail both. The functional job gets you in the door; the emotional job keeps you there.",
      bridge:
        "WhatsApp's functional job: send free messages. But its emotional job: stay close to people who matter. The emotional layer is why people keep family group chats for years, even when video-calling has improved. The job is about connection, not just messages.",
      formalDefinition:
        "JTBD distinguishes between functional, emotional, and social jobs. Functional jobs describe the task to be done; emotional jobs describe how users want to feel; social jobs describe how they want to be perceived. All three drive product decisions.",
      productExample:
        "WhatsApp Status (2017) addressed an emotional job: users wanted to share life moments with their close network without the performance anxiety of public platforms like Instagram. The job was 'be present with close friends' — different from messaging.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },
    {
      conceptName: "MVP",
      levelNumber: 2,
      analogy:
        "There are two kinds of MVP mistakes: building too little (a landing page that tells you nothing) and building too much (a six-month prototype that costs a year to rebuild). The real skill is identifying the exact riskiest assumption and building just enough to test it.",
      bridge:
        "When WhatsApp added push notifications (a critical dependency on Apple's APNS), they didn't build a full messaging app first. Push notifications were the riskiest assumption — without them, messaging apps fail. They validated that single capability before building everything else.",
      formalDefinition:
        "An effective MVP tests the riskiest assumption about your product's value proposition with the least possible investment. The discipline is assumption mapping: listing your assumptions ranked by risk, then designing the smallest experiment to test each.",
      productExample:
        "WhatsApp's group messaging feature was itself an MVP. Rather than building full group management (admins, permissions, media), they shipped basic group text. Real usage data — people creating family groups, sports teams, work chats — then drove every subsequent feature.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },
    {
      conceptName: "Network Effects",
      levelNumber: 2,
      analogy:
        "Not all network effects are equal. A fax machine has a weak network effect — it gets more useful with each user, but anyone can buy a fax machine. WhatsApp has a strong one — you can't text on WhatsApp unless the other person is already there. The switching cost is the entire network.",
      bridge:
        "WhatsApp's network effect has a geographic clustering property: it reaches 90%+ penetration in a market before spreading to the next. In Spain, Indonesia, India — once WhatsApp hit critical mass in a country, it became the only messaging app that mattered there.",
      formalDefinition:
        "Network effects vary by strength (weak to strong), type (same-side vs. cross-side), and clustering (global vs. local). Local network effects (your city, your workplace) are often stronger and harder to displace than global ones because switching requires convincing a local cluster.",
      productExample:
        "WhatsApp's 2021 privacy policy update caused a temporary exodus — but most users returned. The migration to Telegram was incomplete because their specific family groups and work chats hadn't moved. Local clustering made the network effect almost impossible to abandon.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },

    // ── User Research L2 ────────────────────────────────────────────────────
    {
      conceptName: "User Personas",
      levelNumber: 2,
      analogy:
        "A persona is only as useful as the decisions it changes. If your team would make the same product decisions without the persona, it's decorative, not functional. A working persona creates disagreement — it rules things out.",
      bridge:
        "As WhatsApp grew, the 'International Connector' persona fractured into segments: teenagers in Brazil using WhatsApp for school groups, small business owners in Nigeria using it for customer service, elderly users in Europe for family calls. Each segment had different needs.",
      formalDefinition:
        "Personas have a failure mode: they get built once and never updated. Evidence-based personas should be refreshed as the user base evolves. Proto-personas (hypothesis-driven, built quickly) are often more actionable than exhaustive research-backed ones that take months to create.",
      productExample:
        "WhatsApp Business was built for a persona that didn't exist in 2009: the 'Micro-entrepreneur' — a small business owner using personal WhatsApp for customer conversations. Identifying this emerging persona from usage data led directly to a new product line worth billions.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },
    {
      conceptName: "Pain Points",
      levelNumber: 2,
      analogy:
        "Pain points have a hierarchy. Surface pain is the symptom the user complains about ('this is slow'). Root pain is the underlying cause ('I can't trust this tool'). The best products address root pain, not just surface pain — otherwise users complain about the solution too.",
      bridge:
        "WhatsApp's surface pain was SMS costs. But the root pain was isolation — the feeling of being disconnected from family across borders. WhatsApp solved the root pain; that's why emotional attachment to the product is so strong compared to purely functional substitutes.",
      formalDefinition:
        "Pain points can be mapped along a severity spectrum: latent (users don't know they have it), passive (users notice but tolerate it), and active (users are actively seeking alternatives). Products that solve active pains scale fastest; solving latent pains creates new markets.",
      productExample:
        "When WhatsApp introduced voice messages in 2013, they were solving a latent pain: users didn't know they needed async audio until they tried it. Typing was the active pain they were solving. Voice notes became one of the most-used features — a classic latent-pain product success.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },
    {
      conceptName: "User Interviews",
      levelNumber: 2,
      analogy:
        "Interviews are like archaeology — you're digging for what's buried, not cataloguing what's on the surface. The best interview question isn't 'what do you want?' but 'tell me about the last time you…' — past behaviour is the richest seam.",
      bridge:
        "When WhatsApp was considering adding channels (broadcast lists), good interview technique would have been: 'Tell me about the last time you shared something with a large group of people and felt it didn't work the way you wanted.' Not: 'Would you use a broadcast feature?'",
      formalDefinition:
        "Effective user interviews use the TEDW technique: Tell me about a time, Explain what you mean, Describe what happened, Walk me through it. These prompts extract concrete episodes rather than hypothetical preferences, making the data far more reliable for product decisions.",
      productExample:
        "WhatsApp Communities (2022) was built on interview insights about how group admins were managing multiple related groups. The pain: coordinating across 5 separate groups for the same community. Interviews surfaced this pattern; Communities was the response.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },
    {
      conceptName: "User Story Mapping",
      levelNumber: 2,
      analogy:
        "Story maps go wrong when teams treat them as backlogs with pictures. A story map is a conversation tool, not a documentation artefact. The value is in the discussion it forces — not the map itself. When the map is done and the team agrees, you've built shared understanding.",
      bridge:
        "WhatsApp's Communities feature required a story map that spanned two user types: the community admin and the community member. A two-lane map shows that an admin's 'create community' story must complete before a member's 'join community' story can start — dependency management in one glance.",
      formalDefinition:
        "Advanced story mapping includes swimming lanes for different user roles, explicit dependency arrows between stories, and release boundaries that cut across the map horizontally. The release boundary tool is especially powerful: it forces the team to answer 'what is the minimum viable slice?' for each user type simultaneously.",
      productExample:
        "When WhatsApp Business added catalogue features (2019), a story map would have revealed that merchants (who build catalogues) and customers (who browse them) needed to be designed in lockstep — you can't ship browsing without catalogues, and building catalogues without browsing is demotivating for merchants.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },

    // ── Metrics & Analytics L2 ──────────────────────────────────────────────
    {
      conceptName: "North Star Metric",
      levelNumber: 2,
      analogy:
        "The North Star can mislead you if you optimise for it narrowly. A navigation app with 'routes completed' as its NSM might route you through dangerous areas to maximise completions. Always pair your North Star with a counter-metric — the one thing that tells you the NSM is being gamed.",
      bridge:
        "WhatsApp's 'messages sent per day' can be gamed by spam and bot activity. Their counter-metric must be something like 'message response rate' or 'conversations with replies' — ensuring the messages represent real human communication, not artificial inflation.",
      formalDefinition:
        "North Star Metrics should be paired with guardrail metrics (counter-metrics that prevent gaming) and input metrics (leading indicators teams can influence directly). The NSM is a lagging outcome; input metrics like onboarding completion rate or daily conversation start rate give teams actionable targets.",
      productExample:
        "When Meta monetised WhatsApp Business, 'messages sent' was no longer sufficient as the NSM — it didn't capture business value. They shifted to 'business conversations that result in a transaction', a composite metric that aligned the NSM with actual commercial impact. NSMs evolve as business models mature.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },
    {
      conceptName: "Pirate Metrics (AARRR)",
      levelNumber: 2,
      analogy:
        "AARRR is a diagnostic framework, not a prescriptive one. The goal isn't to optimise every stage simultaneously — it's to find your biggest leak first. A startup with 10% Activation is wasting effort on Referral. Fix the biggest hole before adding more water.",
      bridge:
        "WhatsApp's AARRR evolved as it scaled. Early stage: the Activation problem (getting someone to send their first message). Growth stage: the Retention problem (keeping users after their contact network joined). Maturity stage: the Revenue problem (monetising without destroying the model). Different eras, different buckets to fix.",
      formalDefinition:
        "AARRR analysis requires cohort thinking: tracking groups of users who joined in the same week/month to see how their journey through the funnel evolves over time. Aggregate funnel data hides cohort-specific problems. A cohort with 80% Activation but 20% D30 Retention has a different problem than one with 40% Activation but 70% D30 Retention.",
      productExample:
        "WhatsApp's decision to send SMS invites to contacts (2010) was an Activation hack — it solved the cold-start problem for new users who had no WhatsApp contacts yet. By seeding activation artificially, they bootstrapped the network effect that eventually made organic activation the norm.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },
    {
      conceptName: "Retention",
      levelNumber: 2,
      analogy:
        "Retention has layers. Acquisition retention (do users come back at all?) is the baseline. Engagement retention (are they doing the thing that creates value?) is what matters. Resurrection retention (can you win back churned users?) is the hardest. Most teams only track the first and miss the other two.",
      bridge:
        "WhatsApp's resurrection mechanic: when a contact who was on WhatsApp joins a new group, dormant users get a notification that pulls them back. Resurrection through social triggers — someone else's activity bringing you back — is more powerful than any re-engagement email.",
      formalDefinition:
        "Retention curves that flatten above 0% indicate a product has found a retained core. The shape of the curve tells the story: steep initial drop followed by flat tail = strong core with weak onboarding. Gradual decline with no flatline = weak product-market fit. Flat from day 1 = exceptional early activation.",
      productExample:
        "WhatsApp's D1 retention is exceptionally high because new users almost always receive a message from an existing contact within their first hour — the social network bootstraps immediate retention. Products that engineer 'welcome moments' (someone else welcoming you) achieve this effect.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },
    {
      conceptName: "A/B Testing",
      levelNumber: 2,
      analogy:
        "A/B tests answer the 'what' but not the 'why'. Test A beats Test B — great. But without a hypothesis about why, you can't generalise the learning. A result without a theory is just a lucky guess. Build a hypothesis first, then design the test to confirm or disprove it.",
      bridge:
        "When Meta A/B tested different WhatsApp Business onboarding flows, the winning variant wasn't just applied globally. The team dug into why it won: it reduced the number of required fields. That learning — 'every required field costs 8% completion' — became a principle applied across all WhatsApp onboarding.",
      formalDefinition:
        "A/B testing best practices: pre-register your hypothesis and minimum detectable effect before running; run for full business cycles (include weekends, not just weekdays); ensure mutual exclusivity and exhaustive coverage of variants; and analyse by intention-to-treat, not just users who saw the treatment.",
      productExample:
        "WhatsApp's notification permission prompt testing is a case study in A/B discipline. Testing 4 variants of the permission rationale copy (why WhatsApp needs notifications) across 4 markets simultaneously revealed that localised copy outperformed translated global copy by 12% — a learning that changed their localisation strategy.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },

    // ── Roadmap & Prioritisation L2 ─────────────────────────────────────────
    {
      conceptName: "ICE Scoring",
      levelNumber: 2,
      analogy:
        "ICE is a starting point, not the final answer. Its weakness is that scores are subjective — two PMs scoring the same feature will get different numbers. The value isn't the number itself; it's the conversation the scoring forces. When two people score Impact differently, that disagreement surfaces assumptions worth discussing.",
      bridge:
        "WhatsApp's PM team would use ICE differently for different feature types: infrastructure investments (low Impact short-term, high long-term) score badly on ICE. The framework needs adjustment for foundational work — you need a separate track that isn't competing on the same scale.",
      formalDefinition:
        "ICE scoring has documented weaknesses: it treats Impact, Confidence, and Ease as equally weighted when they often aren't; it doesn't account for dependencies (a low-ICE feature that unblocks a high-ICE one); and it can bias toward small, easy wins over strategic bets. Use it as a first-pass filter, not as the final judge.",
      productExample:
        "WhatsApp's multi-device support (2021) would have scored poorly on ICE: low Confidence (technically very hard), low Ease (months of infrastructure work). But it was strategically essential — users were leaving for Telegram. Strategic necessity trumps ICE score when the table stakes are threatened.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },
    {
      conceptName: "MoSCoW Method",
      levelNumber: 2,
      analogy:
        "MoSCoW's danger is Must Have creep: everything becomes Must Have, and the framework loses its teeth. The discipline is defending the Must Have list. If a stakeholder says 'this must be in the launch', your job is to ask: 'what happens if we launch without it?' If the answer isn't 'the product fails or harms users', it probably isn't a Must Have.",
      bridge:
        "When WhatsApp built Business API, every potential enterprise client had 'requirements' they called Must Haves. The PM had to distinguish real Must Haves (message delivery receipts — no business can operate without confirmation their message arrived) from Should Haves dressed up as Must Haves (custom branding on message headers).",
      formalDefinition:
        "MoSCoW works best with explicit timeboxing: the 'Won't Have' category should always be qualified with 'for this release'. A Won't Have in release 1 often becomes a Should Have in release 2 if it's valuable but not critical. Without the timeboxing, Won't Have implies permanent rejection — which kills stakeholder trust.",
      productExample:
        "WhatsApp's phased encryption rollout used MoSCoW per rollout phase: Must Have for Phase 1 (encrypt messages in transit), Should Have for Phase 2 (encrypt media), Could Have for Phase 3 (encrypted backups), Won't Have (at the time) for metadata encryption — a structured, defensible sequence.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },
    {
      conceptName: "OKRs",
      levelNumber: 2,
      analogy:
        "OKRs fail in two ways: Key Results that are really outputs (launch 3 features), not outcomes (increase activation by 15%); and Objectives so vague they could mean anything (improve user experience). The test: if you achieved the KRs and the Objective still feels unmet, your KRs were wrong. If the Objective is too vague to fail, rewrite it.",
      bridge:
        "Meta's WhatsApp team struggled with OKRs post-acquisition: the Objective 'grow WhatsApp globally' was so broad it couldn't be wrong. When they switched to market-specific OKRs (India: 'become the primary payments layer for 10M users') the team had something concrete to optimise against.",
      formalDefinition:
        "OKR anti-patterns: sandbagging (setting KRs you know you'll hit), key results that are purely output-based (ship X features), and KRs that can be gamed (increase 'active users' by relaxing the activity definition). OKRs should be set so that 70% achievement is considered success — the 30% miss rate signals appropriate ambition.",
      productExample:
        "WhatsApp Business OKR failure and recovery: initial KR was 'onboard 100K businesses'. After one quarter they had 94K businesses but 60% had sent zero messages — the KR was measuring the wrong thing. They revised to 'businesses with 10+ conversations per month', which changed their entire activation strategy.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },
    {
      conceptName: "Now-Next-Later Roadmap",
      levelNumber: 2,
      analogy:
        "The Now-Next-Later roadmap is a living document — not a contract. Its value degrades if it's never updated. A roadmap that was correct six months ago but hasn't changed despite new information is worse than no roadmap: it signals that the team ignores what they learn.",
      bridge:
        "When Apple announced iOS 16 changes to notification permissions, WhatsApp's 'Next' column had to change overnight. Features that depended on notification delivery rates moved to 'Later'; notification settings UI moved to 'Now'. A flexible roadmap format absorbed the disruption without a crisis.",
      formalDefinition:
        "Now-Next-Later roadmaps are reviewed on a cadence: Now items weekly (are we on track?), Next items monthly (are they still the right priorities?), Later items quarterly (are these still strategically relevant?). The cadence prevents the roadmap from becoming stale while avoiding the overhead of constant replanning.",
      productExample:
        "WhatsApp's 2023 strategic pivot to Communities required moving 'community admin tools' from Later to Now and pushing back 'enhanced status' from Next to Later. The Now-Next-Later format made this reprioritisation communicable to all stakeholders in a single updated slide — no missed dependencies.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },

    // ── Product Strategy L2 ──────────────────────────────────────────────────
    {
      conceptName: "Moats & Defensibility",
      levelNumber: 2,
      analogy:
        "Moats erode. A 15th-century stone moat didn't stop cannons; a data moat doesn't stop regulation. The best companies don't just protect their moat — they keep digging new ones. By the time competitors breach the network effect moat, you should have built a switching cost moat on top.",
      bridge:
        "WhatsApp layered its moats over time: 2009 (network effect), 2014 (switching cost via message history after acquisition), 2016 (end-to-end encryption as a trust moat), 2018 (WhatsApp Business as a two-sided platform moat). Each layer reinforces the others.",
      formalDefinition:
        "Moat maintenance requires a threat model: identifying which forces could erode each moat (regulation, technology, competitor, consumer behaviour change) and quantifying their timeline. Companies that treat moats as permanent become complacent; those that treat them as temporary keep building.",
      productExample:
        "WhatsApp's encryption moat was threatened by the EU's Digital Markets Act (2022), which required interoperability with other messaging apps. If WhatsApp must connect to iMessage or Telegram, the network effect moat weakens. This forced WhatsApp to invest in new moats — deeper integrations with Meta's ad ecosystem.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },
    {
      conceptName: "Platform Thinking",
      levelNumber: 2,
      analogy:
        "Platform strategy has a tension: too open and you lose control of quality (the platform becomes a garbage dump); too closed and you don't get the ecosystem effects that make platforms valuable (the mall without tenants). The governance rules you set for your platform determine which side of that tension you land on.",
      bridge:
        "WhatsApp Business API governance: too open early on led to spam and scam messages from businesses, damaging trust with consumers. WhatsApp tightened onboarding (verified business accounts, message templates requiring approval), sacrificing short-term growth for long-term platform health.",
      formalDefinition:
        "Platform governance covers four dimensions: access rules (who can join), interaction rules (what's allowed), pricing rules (how value is captured), and quality rules (what gets removed). Platforms that get governance right build compounding ecosystems; platforms that get it wrong become adversarial for all participants.",
      productExample:
        "WhatsApp's 2023 move to restrict businesses to pre-approved message templates for outbound messaging was a quality governance decision. It hurt short-term business flexibility but dramatically reduced spam rates and improved consumer trust metrics — a platform protecting its most important asset: the consumer relationship.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },
    {
      conceptName: "Product Vision",
      levelNumber: 2,
      analogy:
        "Vision and strategy are often confused. Vision is where you're going ('a world where anyone communicates freely'). Strategy is how you'll get there ('by building the most reliable, cheapest messaging infrastructure on every device'). A clear vision can survive strategy changes; a strategy that changes the vision destroys alignment.",
      bridge:
        "Meta's 2021 push to integrate WhatsApp with Instagram and Messenger tested WhatsApp's vision. The integration conflicted with WhatsApp's implicit vision of private, simple communication. Jan Koum and Brian Acton had both left. The vision was being renegotiated — visibly, to users, which caused the privacy policy backlash.",
      formalDefinition:
        "Product visions should be tested against the 'future press release' technique: write the headline you want in 5 years. If your current decisions wouldn't generate that headline, your strategy is misaligned with your vision. Conversely, if multiple strategies could produce the same headline, your vision is strong enough to survive strategy pivots.",
      productExample:
        "WhatsApp's 'no ads, no games, no gimmicks' wasn't just a product decision — it was a vision statement in product form. Every feature that was rejected (in-app ads, games, tipping features, read-receipt monetisation) was rejected against this implicit vision. The constraint created brand clarity.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },
    {
      conceptName: "Competitive Analysis",
      levelNumber: 2,
      analogy:
        "Most competitive analysis is a snapshot — a point-in-time comparison of features. The dangerous kind of competition isn't the competitor you can see today; it's the trajectory you're not tracking. Map where competitors will be in 18 months, not where they are today.",
      bridge:
        "WhatsApp's failure to track Telegram's trajectory (2013–2018) meant they were always responding to features Telegram had shipped 12 months earlier — bots, channels, large groups. A trajectory analysis would have shown these were coming and allowed proactive responses.",
      formalDefinition:
        "Advanced competitive analysis uses strategic mapping (plotting competitors on axes like 'openness vs. privacy' and 'simplicity vs. feature richness') to find whitespace, and trajectory analysis (tracking competitor release cadences and strategic acquisitions) to predict future moves before they happen.",
      productExample:
        "When WhatsApp analysed Signal's growth in 2020 (triggered by the privacy policy backlash), trajectory analysis revealed Signal was adding features fast. Rather than matching features, WhatsApp counter-positioned on network size — 'Signal has privacy, we have privacy AND 2 billion people you know.' Different competitive response.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },

    // ── Go-To-Market L2 ──────────────────────────────────────────────────────
    {
      conceptName: "Distribution Strategy",
      levelNumber: 2,
      analogy:
        "Distribution strategies have leverage points — small inputs that unlock large outputs. WhatsApp's leverage point was contact sync: one feature that, done well, made the entire word-of-mouth flywheel turn faster. Finding your distribution leverage point is more valuable than having many distribution channels.",
      bridge:
        "WhatsApp's contact sync leverage: instead of just showing you which of your contacts are on WhatsApp, the app also notified your contacts that you'd joined. One user joining triggered notifications to their entire address book — a notification that was genuinely useful, not spam. Distribution leverage in one API call.",
      formalDefinition:
        "Distribution leverage analysis: for each channel, calculate the LTV/CAC ratio and the viral coefficient contribution. The highest-leverage channel is typically the one that pays for itself through downstream referrals. Distribution strategies should be designed to find and exploit one leverage point, not spread effort evenly across many channels.",
      productExample:
        "WhatsApp's 2015 web client (WhatsApp Web) was a distribution strategy expansion, not just a feature. It brought WhatsApp to desktop-first users who hadn't adopted it on mobile. New distribution surface → new user segment → expanded network → more value for everyone. Distribution decisions compound.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },
    {
      conceptName: "Viral Loops",
      levelNumber: 2,
      analogy:
        "Viral loops have a cycle time as well as a coefficient. A viral coefficient of 1.2 with a 90-day cycle time grows much slower than one with a 3-day cycle time. The fastest-growing viral products shorten the cycle time — how quickly an invited user converts — not just the number of invites sent.",
      bridge:
        "WhatsApp's viral cycle time: you install the app → your contacts are notified → they reply to your first message within hours (because it's free and instant) → they're now active users. The whole loop completed in under 24 hours. That cycle time, combined with a coefficient >1, drove the famous 'impossible to add servers fast enough' growth.",
      formalDefinition:
        "The viral growth model: new users this cycle = existing users × invite rate × conversion rate. Viral coefficient = invite rate × conversion rate. Cycle time determines how many times the loop turns per month. Optimising cycle time (reducing friction in the conversion step) often has more impact than increasing the invite rate.",
      productExample:
        "WhatsApp's 2012 addition of delivery notifications (single grey tick → double grey tick → double blue tick) shortened the viral cycle time by reducing uncertainty. When your message showed 'delivered', you knew the recipient had the app. The ticks were a conversion tool, not just a UX feature.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },
    {
      conceptName: "Product-Led Growth",
      levelNumber: 2,
      analogy:
        "PLG has a paradox: the better your product does its job, the less visible your growth engine becomes. It looks like magic. The discipline is identifying which product interactions cause acquisition and building instruments to measure them — because if you can't measure the growth engine, you can't tune it.",
      bridge:
        "WhatsApp's PLG instrumentation challenge: because they had no accounts and minimal tracking (by design, for privacy), they couldn't directly measure which product actions led to new signups. They inferred from aggregate data — message volume spikes in a city before a sharp user growth spike. PLG requires proxy metrics when direct measurement is unavailable.",
      formalDefinition:
        "PLG metrics: Product Qualified Leads (PQLs) — users who have hit the activation moment and are likely to convert or refer; Time to Value (TTV) — how quickly new users experience the core value; and Expansion Revenue Rate — for B2B PLG, the rate at which self-serve users upgrade to paid. Each metric identifies a different lever in the PLG engine.",
      productExample:
        "WhatsApp Business API pricing shifted to a conversation-based model in 2023 — businesses pay per conversation rather than per message. This PLG-aligned pricing lets businesses start free, prove value, and pay as they scale. The pricing model itself is a PLG mechanism: low barrier to entry, cost scales with value received.",
      isNewAtThisLevel: false,
      pointsReward: 20,
    },
  ];

  const levelInserts = levelDefs.map((l) => ({
    conceptId: conceptMap[l.conceptName]!,
    levelNumber: l.levelNumber,
    analogy: l.analogy,
    bridge: l.bridge,
    formalDefinition: l.formalDefinition,
    productExample: l.productExample,
    isNewAtThisLevel: l.isNewAtThisLevel,
    pointsReward: l.pointsReward,
  }));

  const levels = await db
    .insert(conceptLevelsTable)
    .values(levelInserts)
    .returning();

  console.log("Created concept levels:", levels.length);

  const levelLookup = Object.fromEntries(
    levels.map((l) => {
      const def = levelDefs[levels.indexOf(l)];
      return [`${def?.conceptName}-${l.levelNumber}`, l.id];
    }),
  );

  // ── MCQs — 2 per concept (46 total) ─────────────────────────────────────
  const mcqDefs: Array<{
    conceptName: string;
    levelNumber: number;
    question: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    correctOption: "a" | "b" | "c" | "d";
    explanation: string;
    pointsReward: number;
    displayOrder: number;
  }> = [
    // Product-Market Fit
    {
      conceptName: "Product-Market Fit",
      levelNumber: 1,
      question: "Which signal most clearly indicates WhatsApp had achieved product-market fit in its early days?",
      optionA: "The team hired a large marketing agency",
      optionB: "Users organically shared the app and servers struggled to keep up",
      optionC: "They raised a Series A round",
      optionD: "They launched on the App Store with a press release",
      correctOption: "b",
      explanation: "Organic growth that outpaces infrastructure is the classic PMF signal — users pull the product into the market rather than being pushed.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "Product-Market Fit",
      levelNumber: 1,
      question: "Sean Ellis defines PMF as the point where at least what percentage of users say they'd be 'very disappointed' if the product disappeared?",
      optionA: "20%",
      optionB: "30%",
      optionC: "40%",
      optionD: "50%",
      correctOption: "c",
      explanation: "Sean Ellis's benchmark is 40%. Below that, you haven't found PMF yet — keep iterating on the product or market segment.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // Jobs-To-Be-Done
    {
      conceptName: "Jobs-To-Be-Done",
      levelNumber: 1,
      question: "In JTBD terms, what was the primary 'job' users hired WhatsApp to do in 2009?",
      optionA: "Share photos with friends",
      optionB: "Play mobile games together",
      optionC: "Send free messages instead of paying SMS rates",
      optionD: "Build a professional network",
      correctOption: "c",
      explanation: "The job was crystal clear: cheap/free international messaging. JTBD clarity is what kept WhatsApp focused on doing that one thing perfectly.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "Jobs-To-Be-Done",
      levelNumber: 1,
      question: "According to JTBD, why did WhatsApp succeed where many feature-rich competitors failed?",
      optionA: "It had better branding and a larger marketing budget",
      optionB: "It was the only cross-platform messaging app",
      optionC: "It focused relentlessly on a single, well-defined job rather than adding features",
      optionD: "It was backed by a larger technology company from the start",
      correctOption: "c",
      explanation: "JTBD reveals that success comes from nailing one job better than anyone else. WhatsApp's restraint — no ads, no games, just messaging — was a feature, not a limitation.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // MVP
    {
      conceptName: "MVP",
      levelNumber: 1,
      question: "What was WhatsApp's actual MVP — the first version that shipped?",
      optionA: "A group messaging app with photo sharing",
      optionB: "A status-update app that showed what contacts were doing",
      optionC: "A voice calling app with free international minutes",
      optionD: "A clone of BlackBerry Messenger",
      correctOption: "b",
      explanation: "WhatsApp v1 was a status app — 'In a meeting', 'At the gym'. Jan Koum spotted users using statuses like async messages and pivoted to actual messaging. The MVP taught him the real product.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "MVP",
      levelNumber: 1,
      question: "Which principle does the 'skateboard to car' MVP analogy best illustrate?",
      optionA: "Always build the cheapest possible version of a product",
      optionB: "Ship something that solves the core problem, even if imperfect, to learn before adding complexity",
      optionC: "Design products that can easily be upgraded over time",
      optionD: "Never ship a product until it's fully polished",
      correctOption: "b",
      explanation: "The analogy shows that an MVP must solve the core job (transportation) even if it's simpler than the final product. You learn from real users, then iterate — not the other way around.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // Network Effects
    {
      conceptName: "Network Effects",
      levelNumber: 1,
      question: "WhatsApp's network effect is best described as which type?",
      optionA: "Indirect two-sided network effect",
      optionB: "Direct same-side network effect",
      optionC: "Data network effect",
      optionD: "Infrastructure network effect",
      correctOption: "b",
      explanation: "WhatsApp has a direct network effect — each new user directly increases value for all other users on the same side of the network (senders and receivers are the same group).",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "Network Effects",
      levelNumber: 1,
      question: "Why couldn't Telegram's superior features overcome WhatsApp's network effect in most markets?",
      optionA: "Telegram had worse performance and higher latency",
      optionB: "WhatsApp was cheaper to download",
      optionC: "The social cost of coordinating a move — getting all your contacts to switch — was too high",
      optionD: "Regulators blocked Telegram in key markets",
      correctOption: "c",
      explanation: "Network effects create switching costs that aren't about the product itself — they're about the network. When everyone you message is on WhatsApp, switching requires convincing all of them too.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // User Personas
    {
      conceptName: "User Personas",
      levelNumber: 1,
      question: "Which description best defines WhatsApp's core user persona in 2009?",
      optionA: "Tech-savvy teenager who wanted to avoid parental monitoring",
      optionB: "First-generation immigrant paying high SMS costs to stay in touch with family abroad",
      optionC: "Business professional needing encrypted communication",
      optionD: "Gamer looking for a voice chat solution",
      correctOption: "b",
      explanation: "The 'International Connector' persona — someone with high SMS costs and strong motivation to communicate cheaply across borders — shaped every early WhatsApp decision.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "User Personas",
      levelNumber: 1,
      question: "How did WhatsApp's persona-driven design manifest in its product decisions?",
      optionA: "They added games and stickers to increase engagement",
      optionB: "They built a web version early to appeal to desktop users",
      optionC: "They kept the UI minimal with no ads, optimised for low data usage and reliability",
      optionD: "They partnered with telecoms to offer bundled data plans",
      correctOption: "c",
      explanation: "Serving a persona with limited data, basic smartphones, and reliability needs meant ruthlessly avoiding features that didn't serve them — no ads, no games, simple design.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // Pain Points
    {
      conceptName: "Pain Points",
      levelNumber: 1,
      question: "What was the primary pain point WhatsApp solved in its first two years?",
      optionA: "Slow internet speeds on mobile",
      optionB: "Lack of a social feed for photo sharing",
      optionC: "High cost of international SMS messages",
      optionD: "Difficulty finding new friends online",
      correctOption: "c",
      explanation: "International SMS at $0.25/message was a real financial burden. WhatsApp removed this cost entirely — a genuine, urgent pain point with a clear willingness to pay.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "Pain Points",
      levelNumber: 1,
      question: "What does the 'blue tick' read receipt reveal about addressing pain points?",
      optionA: "Solving one pain point can introduce a new one — anxiety about being seen without reply",
      optionB: "Pain points should never be addressed if they could create controversy",
      optionC: "Read receipts are universally loved and reduce user anxiety",
      optionD: "WhatsApp made a mistake by adding read receipts",
      correctOption: "a",
      explanation: "The blue tick solved message-delivery anxiety but created response-pressure anxiety. Good PMs anticipate second-order effects of solving pain points — no solution is without tradeoffs.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // User Interviews
    {
      conceptName: "User Interviews",
      levelNumber: 1,
      question: "What research method best describes Jan Koum's approach to learning about user needs?",
      optionA: "Sending out mass email surveys to existing users",
      optionB: "Hiring a market research firm to conduct focus groups",
      optionC: "Direct observation of immigrants in cafes and listening to their SMS complaints",
      optionD: "Analysing app store reviews of competitor products",
      correctOption: "c",
      explanation: "Koum used direct observation and informal conversation — the essence of good user research. Real behaviour and candid complaints beat structured surveys for uncovering genuine needs.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "User Interviews",
      levelNumber: 1,
      question: "Why do user interviews often reveal more than surveys?",
      optionA: "They are cheaper and faster to conduct at scale",
      optionB: "They surface unconscious behaviours, context, and emotion that closed questions cannot capture",
      optionC: "Survey data is less statistically reliable",
      optionD: "Interviews are required by most product management frameworks",
      correctOption: "b",
      explanation: "The milkshake example shows how observation and open conversation reveal the real job (staying full during a commute) that a survey asking 'why do you buy milkshakes?' would miss entirely.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // User Story Mapping
    {
      conceptName: "User Story Mapping",
      levelNumber: 1,
      question: "In a user story map for WhatsApp v1, what would appear in the top row?",
      optionA: "Video calling, status updates, and stickers",
      optionB: "Open app, find contact, send text, receive confirmation",
      optionC: "Register account, choose username, set profile photo",
      optionD: "Create group, invite members, set group name",
      correctOption: "b",
      explanation: "The top row of a story map is the MVP spine — the minimum sequence of actions needed to deliver core value. Everything else is layered below for later releases.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "User Story Mapping",
      levelNumber: 1,
      question: "What is the main benefit of the horizontal axis in a user story map?",
      optionA: "It shows how technically complex each feature is",
      optionB: "It sequences user activities in the order they naturally occur in the journey",
      optionC: "It groups stories by the team that will build them",
      optionD: "It ranks stories by business value",
      correctOption: "b",
      explanation: "The horizontal axis preserves the user's narrative flow — left to right mirrors the actual user journey. This prevents teams from building features in isolation and losing sight of the whole experience.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // North Star Metric
    {
      conceptName: "North Star Metric",
      levelNumber: 1,
      question: "Why is 'total registered users' a poor North Star Metric for WhatsApp?",
      optionA: "It is too difficult to measure accurately",
      optionB: "It doesn't reflect whether users are getting value — inactive accounts inflate it",
      optionC: "Regulators don't allow it to be tracked",
      optionD: "It grows too fast to be useful",
      correctOption: "b",
      explanation: "Registered users include churned and inactive accounts. A NSM should track core value delivery — 'messages sent per day' or 'daily active users' are better proxies for genuine communication.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "North Star Metric",
      levelNumber: 1,
      question: "Why did WhatsApp track 'messages sent per day' rather than revenue as its North Star?",
      optionA: "Revenue was too hard to measure on mobile",
      optionB: "Messages sent best proxied core user value; revenue would follow if communication thrived",
      optionC: "Investors required a usage metric rather than a financial one",
      optionD: "WhatsApp had no revenue model at the time",
      correctOption: "b",
      explanation: "The NSM should capture the core value exchange, not downstream monetisation. For WhatsApp, communication is the value — if messages go up, everything else (retention, growth, eventual revenue) follows.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // Pirate Metrics (AARRR)
    {
      conceptName: "Pirate Metrics (AARRR)",
      levelNumber: 1,
      question: "Which AARRR stage does WhatsApp's first-message-sent moment represent?",
      optionA: "Acquisition",
      optionB: "Activation",
      optionC: "Retention",
      optionD: "Revenue",
      correctOption: "b",
      explanation: "Activation is the 'aha moment' — when users first experience the core value. For WhatsApp, sending (and receiving) your first free message to a contact abroad is that moment.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "Pirate Metrics (AARRR)",
      levelNumber: 1,
      question: "WhatsApp removed its $0.99/year fee in 2016. Which AARRR stage did this decision prioritise?",
      optionA: "Revenue — simplifying the payment model",
      optionB: "Acquisition — removing a barrier to sign-up",
      optionC: "Retention — keeping active users happy",
      optionD: "Referral — encouraging users to invite more people",
      correctOption: "b",
      explanation: "Removing the fee eliminated a friction point that prevented users in developing markets from signing up. They optimised the Acquisition stage, accepting zero Revenue to maximise network growth.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // Retention
    {
      conceptName: "Retention",
      levelNumber: 1,
      question: "What product mechanic most explains WhatsApp's exceptional retention rates?",
      optionA: "Push notification spam",
      optionB: "Gamification badges and streaks",
      optionC: "Integration into daily social rituals via group chats",
      optionD: "Paid loyalty rewards",
      correctOption: "c",
      explanation: "WhatsApp became the home of family groups, friend circles, and work coordination — habitual, socially obligated use. This type of retention is far stickier than any gamification mechanic.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "Retention",
      levelNumber: 1,
      question: "What is the key difference between D1 retention and D30 retention as metrics?",
      optionA: "D1 measures downloads; D30 measures paid conversions",
      optionB: "D1 shows if the onboarding worked; D30 shows if the core product value is habit-forming",
      optionC: "D30 is always more important than D1 for growth-stage products",
      optionD: "D1 and D30 measure the same thing at different time scales",
      correctOption: "b",
      explanation: "D1 reveals whether users experienced value quickly enough to return the next day — an onboarding signal. D30 reveals whether the product became part of their routine — the habit-formation signal.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // A/B Testing
    {
      conceptName: "A/B Testing",
      levelNumber: 1,
      question: "What is the main risk of ending an A/B test too early?",
      optionA: "The test becomes too expensive to run",
      optionB: "You may mistake a random fluctuation for a real effect before reaching statistical significance",
      optionC: "Users in the control group become aware of the experiment",
      optionD: "The engineering team loses interest in the results",
      correctOption: "b",
      explanation: "Stopping early (peeking) inflates false positive rates. You need enough data to reach statistical significance — otherwise you're making a product decision on noise, not signal.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "A/B Testing",
      levelNumber: 1,
      question: "When WhatsApp tested read-receipt rollout on a subset of users, what type of experiment was this?",
      optionA: "A multivariate test comparing more than two variants",
      optionB: "A holdout group experiment to measure long-term retention impact",
      optionC: "A canary release / gradual rollout used as a pre-launch A/B test",
      optionD: "A qualitative usability test with recruited participants",
      correctOption: "c",
      explanation: "Canary releases (shipping to a small %) are a form of A/B testing where the control group has the old experience and the treatment group has the new feature — monitoring metrics before full rollout.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // ICE Scoring
    {
      conceptName: "ICE Scoring",
      levelNumber: 1,
      question: "A WhatsApp PM scores two features: Payments (Impact 9, Confidence 5, Ease 3) and Voice Notes (Impact 8, Confidence 9, Ease 9). Which should ship first?",
      optionA: "Payments, because the Impact score is higher",
      optionB: "Voice Notes, because the ICE score is higher (648 vs 135)",
      optionC: "Both at the same time",
      optionD: "Neither — ICE scores below 700 should be dropped",
      correctOption: "b",
      explanation: "ICE score = Impact × Confidence × Ease. Voice Notes = 8×9×9 = 648; Payments = 9×5×3 = 135. Voice Notes wins despite lower Impact because it's far more certain and easier to execute.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "ICE Scoring",
      levelNumber: 1,
      question: "What does the 'Confidence' score in ICE scoring represent?",
      optionA: "How confident the CEO is in the feature idea",
      optionB: "The team's certainty that the estimated Impact will actually materialise",
      optionC: "The probability that engineering can deliver on time",
      optionD: "User confidence scores from survey data",
      correctOption: "b",
      explanation: "Confidence captures epistemic uncertainty — do you have evidence (user research, data, analogues) that the feature will deliver the impact you expect? Low confidence means the impact estimate is speculative.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // MoSCoW Method
    {
      conceptName: "MoSCoW Method",
      levelNumber: 1,
      question: "For WhatsApp's initial launch, which category best fits 'group chat'?",
      optionA: "Must Have — core to the product",
      optionB: "Should Have — high value but not required for launch",
      optionC: "Won't Have — not planned at all",
      optionD: "Could Have — same as Must Have but cheaper to build",
      correctOption: "b",
      explanation: "WhatsApp shipped without group chat in early versions. It was valuable (Should Have) but 1-to-1 messaging proved the core value first. Group chat shipped shortly after as a second-phase priority.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "MoSCoW Method",
      levelNumber: 1,
      question: "What distinguishes 'Must Have' from 'Should Have' in MoSCoW?",
      optionA: "Must Haves are features the CEO requested; Should Haves come from users",
      optionB: "Must Haves are non-negotiable for the product to function or launch; Should Haves add significant value but could ship later",
      optionC: "Must Haves are free to build; Should Haves require significant engineering effort",
      optionD: "They are the same — MoSCoW is just a naming convention",
      correctOption: "b",
      explanation: "Must Haves are minimum viable — without them the product fails or can't ship. Should Haves are high-value additions for the next release. The discipline is being honest about which is which.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // OKRs
    {
      conceptName: "OKRs",
      levelNumber: 1,
      question: "Which of the following is a well-formed Key Result for a WhatsApp growth OKR?",
      optionA: "Improve the onboarding experience",
      optionB: "Make WhatsApp faster",
      optionC: "Increase D7 retention from 62% to 70% by end of quarter",
      optionD: "Launch three new features in Q2",
      correctOption: "c",
      explanation: "A good Key Result is specific, measurable, time-bound, and outcome-oriented. 'Improve onboarding' is a task; '62% to 70% D7 retention' is an outcome you can verify.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "OKRs",
      levelNumber: 1,
      question: "What is the main purpose of having OKRs at company, team, AND individual levels?",
      optionA: "To create bureaucracy that slows down bad decisions",
      optionB: "To align every level of the organisation toward the same strategic direction",
      optionC: "To satisfy investor reporting requirements",
      optionD: "To give managers a way to evaluate individual performance",
      correctOption: "b",
      explanation: "Cascading OKRs create a line of sight from an individual's daily work to the company's strategic direction. Each team's objectives should be contributions toward the level above — alignment is the whole point.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // Now-Next-Later Roadmap
    {
      conceptName: "Now-Next-Later Roadmap",
      levelNumber: 1,
      question: "What is the main advantage of a Now-Next-Later roadmap over a date-based roadmap?",
      optionA: "It is easier to create and requires less data",
      optionB: "It communicates strategic direction without creating false precision around delivery dates",
      optionC: "It allows teams to avoid committing to any work",
      optionD: "It satisfies enterprise customer requirements for fixed release schedules",
      correctOption: "b",
      explanation: "Date-based roadmaps become outdated instantly and erode trust when missed. Now-Next-Later signals priorities and direction — the honesty about uncertainty is a feature, not a limitation.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "Now-Next-Later Roadmap",
      levelNumber: 1,
      question: "In WhatsApp's post-acquisition roadmap: Now=encryption, Next=Business accounts, Later=payments. What does this sequence reveal?",
      optionA: "Payments were considered unimportant",
      optionB: "Each phase builds on the previous — trust (encryption) enables business use, which enables commerce",
      optionC: "The roadmap was driven entirely by regulatory requirements",
      optionD: "WhatsApp had no clear strategy beyond the encryption phase",
      correctOption: "b",
      explanation: "The sequence shows intentional dependency management: you can't ask businesses to transact on a platform users don't trust. Encryption → Business → Payments is a logical value-building sequence.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // Moats & Defensibility
    {
      conceptName: "Moats & Defensibility",
      levelNumber: 1,
      question: "Which of WhatsApp's moats is the hardest for a competitor to replicate?",
      optionA: "The user interface design",
      optionB: "The end-to-end encryption technology",
      optionC: "The fact that all of a user's contacts are already on WhatsApp",
      optionD: "The WhatsApp brand name",
      correctOption: "c",
      explanation: "The network itself is the moat. Technology can be copied, design can be replicated, but you cannot copy 2 billion existing relationships. This is why Telegram's features couldn't displace WhatsApp.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "Moats & Defensibility",
      levelNumber: 1,
      question: "What type of moat do a user's WhatsApp message history and contacts represent?",
      optionA: "Network effect moat",
      optionB: "Switching cost moat — the cost of losing history and re-establishing contact coordination",
      optionC: "Regulatory moat",
      optionD: "Brand moat",
      correctOption: "b",
      explanation: "Switching means losing your conversation archive and having to rebuild all your group memberships. This psychological and practical cost is a switching cost moat — independent of the network effect.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // Platform Thinking
    {
      conceptName: "Platform Thinking",
      levelNumber: 1,
      question: "How does WhatsApp Business API represent a shift to platform thinking?",
      optionA: "WhatsApp became a marketplace for buying goods directly",
      optionB: "WhatsApp opened its infrastructure for businesses to build communication experiences on top of it",
      optionC: "WhatsApp partnered with other messaging apps to share users",
      optionD: "WhatsApp allowed third-party developers to build competing messaging features",
      correctOption: "b",
      explanation: "By opening the API, WhatsApp stopped being just a product and became a platform — a two-sided infrastructure where businesses interact with their customers, with WhatsApp as the facilitating layer.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "Platform Thinking",
      levelNumber: 1,
      question: "What is the key difference between a pipeline business and a platform business?",
      optionA: "Platforms are always technology companies; pipelines are physical businesses",
      optionB: "Pipelines create and push value to consumers; platforms facilitate value creation between multiple user groups",
      optionC: "Platforms are always free; pipelines charge for products",
      optionD: "Pipelines are more profitable than platforms at scale",
      correctOption: "b",
      explanation: "A pipeline (e.g. a newspaper) creates content and sells it to readers. A platform (e.g. WhatsApp Business) enables businesses and consumers to interact — the platform facilitates rather than produces the value.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // Product Vision
    {
      conceptName: "Product Vision",
      levelNumber: 1,
      question: "What makes WhatsApp's implicit vision ('anyone communicates with anyone, instantly and freely') effective?",
      optionA: "It is specific enough to be measured with a single KPI",
      optionB: "It is aspirational and direction-setting without prescribing specific features or tactics",
      optionC: "It was approved by the board and included in the company charter",
      optionD: "It includes a timeline for when the vision will be achieved",
      correctOption: "b",
      explanation: "A good vision is inspiring and durable — it describes the desired future state rather than the path to it. 'Anyone communicates freely' guided decisions for 15+ years without needing to be rewritten.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "Product Vision",
      levelNumber: 1,
      question: "Why did WhatsApp's vision survive Facebook's $19B acquisition intact?",
      optionA: "Facebook was legally required to maintain WhatsApp's original product vision",
      optionB: "The vision aligned with Facebook's own mission of connecting people — acquisition didn't change the direction",
      optionC: "WhatsApp employees refused to change the vision as a condition of staying",
      optionD: "The acquisition only affected monetisation, not product decisions",
      correctOption: "b",
      explanation: "Vision alignment was cited by Zuckerberg as a reason for the acquisition. When a vision is genuinely shared, it transcends ownership changes — the north star doesn't move when the company does.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // Competitive Analysis
    {
      conceptName: "Competitive Analysis",
      levelNumber: 1,
      question: "How did WhatsApp's competitive analysis of BBM and iMessage shape its strategy?",
      optionA: "WhatsApp copied BBM's closed ecosystem model",
      optionB: "WhatsApp identified their platform lock-in as gaps and built a cross-platform, open alternative",
      optionC: "WhatsApp acquired BBM's user base through a partnership",
      optionD: "WhatsApp avoided the messaging space because BBM and iMessage dominated",
      correctOption: "b",
      explanation: "BBM was BlackBerry-only; iMessage was Apple-only. WhatsApp's competitive analysis turned their limitations into its strategy — being on every platform was the counter-positioning that created the opening.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "Competitive Analysis",
      levelNumber: 1,
      question: "What did Telegram's encryption launch teach WhatsApp about competitive analysis?",
      optionA: "WhatsApp should have launched encryption first regardless of readiness",
      optionB: "Competitive pressure can accelerate the timeline for important features and raise quality standards",
      optionC: "WhatsApp should have acquired Telegram to eliminate the threat",
      optionD: "Encryption is not important to messaging users",
      correctOption: "b",
      explanation: "Telegram's move forced WhatsApp to prioritise Signal Protocol integration. Competition raised the bar — WhatsApp's encryption became one of the gold standards in the industry as a result.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // Distribution Strategy
    {
      conceptName: "Distribution Strategy",
      levelNumber: 1,
      question: "Why was launching on Android in 2010 a critical distribution strategy decision for WhatsApp?",
      optionA: "Android had better development tools than iOS at the time",
      optionB: "Android-based Nokia and BlackBerry devices were dominant in WhatsApp's target emerging markets",
      optionC: "Apple rejected WhatsApp's App Store submission",
      optionD: "Android users spent more money on app purchases",
      correctOption: "b",
      explanation: "WhatsApp's target users in India, Brazil, and other emerging markets used Nokia and Android handsets — not iPhones. Meeting them on their platform was the distribution strategy that unlocked those markets.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "Distribution Strategy",
      levelNumber: 1,
      question: "WhatsApp relied on zero paid marketing. What distribution mechanism replaced it?",
      optionA: "PR campaigns and tech journalist reviews",
      optionB: "App Store featured placement through Apple's editorial team",
      optionC: "Contact-driven viral distribution — each new user's contacts received implicit invitations",
      optionD: "Carrier partnerships with pre-installed apps on new handsets",
      correctOption: "c",
      explanation: "Contact sync was WhatsApp's distribution engine — you install the app, it shows you which contacts are already there, and you naturally invite others who aren't. No ad budget required.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // Viral Loops
    {
      conceptName: "Viral Loops",
      levelNumber: 1,
      question: "What is a viral coefficient and what does it mean when it's above 1?",
      optionA: "The number of features in the product; above 1 means the product is complex",
      optionB: "Average new users each existing user brings in; above 1 means the user base grows exponentially",
      optionC: "The ratio of paid to organic users; above 1 means you're spending too much on ads",
      optionD: "Net Promoter Score divided by 10; above 1 is irrelevant",
      correctOption: "b",
      explanation: "A viral coefficient > 1 means each user brings in more than one new user — the product grows exponentially on its own. WhatsApp sustained this for years through contact-based invites.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "Viral Loops",
      levelNumber: 1,
      question: "Why did WhatsApp show the 'Invite Friends' prompt after the 5th conversation rather than immediately after sign-up?",
      optionA: "It was a technical limitation of the early app architecture",
      optionB: "They waited until users were activated and had experienced value — increasing invite conversion rate",
      optionC: "Regulatory requirements prohibited promoting the app before users were engaged",
      optionD: "The prompt was shown at a random time to test different invite moments",
      correctOption: "b",
      explanation: "Timing the invite prompt at the activation moment (after 5 conversations, when users are hooked) dramatically increases conversion. Inviting before value delivery gets ignored; after activation it gets acted on.",
      pointsReward: 10,
      displayOrder: 1,
    },
    // Product-Led Growth
    {
      conceptName: "Product-Led Growth",
      levelNumber: 1,
      question: "What best describes the Product-Led Growth model?",
      optionA: "A model where the product team leads company strategy over sales and marketing",
      optionB: "A go-to-market strategy where the product itself is the primary driver of acquisition, conversion, and retention",
      optionC: "A framework for prioritising product features based on growth metrics",
      optionD: "A sales technique where product demos replace cold outreach",
      correctOption: "b",
      explanation: "PLG means the product does the job of sales and marketing — users discover, adopt, and expand usage through the product experience itself, without needing a salesperson to guide them.",
      pointsReward: 10,
      displayOrder: 0,
    },
    {
      conceptName: "Product-Led Growth",
      levelNumber: 1,
      question: "How did WhatsApp Business demonstrate PLG even without a sales team?",
      optionA: "WhatsApp cold-emailed businesses to offer the Business API",
      optionB: "Businesses discovered and adopted WhatsApp Business because their customers were already messaging them through WhatsApp",
      optionC: "Meta's existing advertiser relationships drove WhatsApp Business adoption",
      optionD: "WhatsApp offered a free trial period to attract businesses",
      correctOption: "b",
      explanation: "Demand was pull, not push. Customers messaging businesses via WhatsApp created the demand signal that brought businesses to the platform. The product generated its own adoption without a sales motion.",
      pointsReward: 10,
      displayOrder: 1,
    },

    // ── L2 MCQs (2 per concept × 23 concepts = 46 more) ────────────────────

    // Product-Market Fit L2
    {
      conceptName: "Product-Market Fit", levelNumber: 2,
      question: "WhatsApp's encryption in 2016 is described as a 'PMF-preservation move'. What does this mean?",
      optionA: "They added encryption to attract enterprise customers who require security",
      optionB: "Privacy concerns were eroding trust with core users; encryption reinforced the fit they had already earned",
      optionC: "Regulators required end-to-end encryption as a condition of operating in Europe",
      optionD: "Encryption improved message delivery speed, which improved user satisfaction",
      correctOption: "b",
      explanation: "PMF is dynamic — it must be continuously re-earned. When privacy threats emerged, WhatsApp preserved fit by acting on its core users' concerns before any competitor. Fit is lost passively if you don't defend it.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "Product-Market Fit", levelNumber: 2,
      question: "What does a retention curve that 'flattens above 0%' indicate about PMF?",
      optionA: "The product has a small but loyal retained core — evidence of sustained PMF",
      optionB: "The product is losing all users slowly over time",
      optionC: "The product needs more marketing to reactivate churned users",
      optionD: "The product has reached market saturation",
      correctOption: "a",
      explanation: "A flat retention tail means some cohort of users keeps using the product indefinitely — they've found genuine value. A declining-to-zero curve means eventual full churn, signalling missing or eroding PMF.",
      pointsReward: 15, displayOrder: 1,
    },

    // Jobs-To-Be-Done L2
    {
      conceptName: "Jobs-To-Be-Done", levelNumber: 2,
      question: "WhatsApp Status addressed an emotional job. What does 'emotional job' mean in JTBD terms?",
      optionA: "A feature that makes users feel excited about the product",
      optionB: "The desired emotional state users want to achieve through the product interaction",
      optionC: "A job driven by emotional rather than rational decision-making",
      optionD: "A feature that reduces user anxiety through better UX design",
      correctOption: "b",
      explanation: "Emotional jobs describe how users want to feel — connected, safe, admired, in control. WhatsApp Status served the emotional job of 'being present with close friends without performance pressure'. Understanding this drove the design (24h disappearing, close friends only, no likes).",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "Jobs-To-Be-Done", levelNumber: 2,
      question: "Why does the JTBD framework distinguish between functional and social jobs?",
      optionA: "Social jobs generate more revenue than functional ones",
      optionB: "Functional jobs are easier to measure; social jobs require qualitative research",
      optionC: "Social jobs describe how users want to be perceived by others — a separate motivation that requires different product solutions",
      optionD: "JTBD doesn't distinguish these — the framework only covers functional jobs",
      correctOption: "c",
      explanation: "Social jobs (how I want others to see me) drive very different features than functional jobs (what I want to accomplish). WhatsApp's no-ad design serves a social job: users don't want to feel 'marketed to' in conversations with loved ones. Missing the social job produces technically correct but emotionally rejected features.",
      pointsReward: 15, displayOrder: 1,
    },

    // MVP L2
    {
      conceptName: "MVP", levelNumber: 2,
      question: "What is 'assumption mapping' in the context of MVP design?",
      optionA: "Documenting all the features you plan to build before starting development",
      optionB: "Listing and ranking the assumptions behind your value proposition by risk, then building the smallest experiment to test the riskiest one",
      optionC: "Mapping user flows to identify which assumptions users have about the product",
      optionD: "Creating a visual diagram of how different product features connect",
      correctOption: "b",
      explanation: "Assumption mapping prevents the common mistake of building an MVP that tests low-risk assumptions (the UI looks nice) while leaving the high-risk ones untested (will users actually pay?). Always identify and test your riskiest assumption first.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "MVP", levelNumber: 2,
      question: "How did WhatsApp's group messaging feature itself demonstrate MVP principles?",
      optionA: "They shipped it fully-featured with admin controls, permissions, and media sharing from day one",
      optionB: "They shipped basic group text only, then used real usage data to determine which group management features to add next",
      optionC: "They tested group messaging with a focus group before shipping it publicly",
      optionD: "They only shipped group messaging after reaching 10 million users to ensure stability",
      correctOption: "b",
      explanation: "Group text was the MVP for the group communications product line. Rather than speculating about what group features users needed, they shipped the minimum, observed how families, sports teams, and work chats actually used groups, then built the features they saw people workarounding.",
      pointsReward: 15, displayOrder: 1,
    },

    // Network Effects L2
    {
      conceptName: "Network Effects", levelNumber: 2,
      question: "What is a 'local network effect' and why is it important for WhatsApp?",
      optionA: "A network effect that only works in a single geographic country",
      optionB: "An effect where value comes from a specific local cluster (city, workplace, family) making it very hard for competitors to dislodge even partial migrations",
      optionC: "A network effect that operates on local Wi-Fi rather than mobile data",
      optionD: "A smaller-scale network effect that only impacts user experience locally",
      correctOption: "b",
      explanation: "Local network effects are more durable than global ones because switching requires convincing your specific local cluster to move together. Even when Telegram offered superior features, the family group chat that hadn't moved was enough to keep most users on WhatsApp.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "Network Effects", levelNumber: 2,
      question: "Why did most users return to WhatsApp after the 2021 privacy policy exodus to Telegram?",
      optionA: "WhatsApp reversed its privacy policy changes after user backlash",
      optionB: "Telegram had performance problems that drove users back",
      optionC: "Local clustering — their specific family groups, work chats, and friend circles hadn't moved, making WhatsApp still irreplaceable",
      optionD: "Meta ran a successful marketing campaign to win users back",
      correctOption: "c",
      explanation: "Network effects protect through clustering. Even users who philosophically preferred Telegram found their real-world networks hadn't moved. The local cluster (not the global user count) is the actual moat — and local clusters are far harder to migrate than individual users.",
      pointsReward: 15, displayOrder: 1,
    },

    // User Personas L2
    {
      conceptName: "User Personas", levelNumber: 2,
      question: "What is the main failure mode of personas in most product teams?",
      optionA: "They are too detailed and slow down product decision-making",
      optionB: "They are built once and never updated as the user base evolves, becoming decorative rather than functional",
      optionC: "They are too abstract to apply to specific feature decisions",
      optionD: "They focus too much on demographics and not enough on psychographics",
      correctOption: "b",
      explanation: "A working persona changes decisions — it rules things out. If your team would make the same choices without the persona, it's not working. Personas must be updated as new data arrives; a 2-year-old persona in a fast-growing product is often worse than no persona.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "User Personas", levelNumber: 2,
      question: "What emerging persona in WhatsApp usage data directly led to the creation of WhatsApp Business?",
      optionA: "Enterprise security officers who needed encrypted group communications",
      optionB: "Micro-entrepreneurs using personal WhatsApp accounts for customer service conversations",
      optionC: "Teenagers using WhatsApp to coordinate social events",
      optionD: "International call centres using WhatsApp for inbound customer support",
      correctOption: "b",
      explanation: "Small business owners were using personal WhatsApp to serve customers — an unmet need visible in usage patterns. Identifying this emerging persona from data, not just surveys, led directly to a multi-billion dollar product line. Persona discovery is an ongoing research process, not a one-time activity.",
      pointsReward: 15, displayOrder: 1,
    },

    // Pain Points L2
    {
      conceptName: "Pain Points", levelNumber: 2,
      question: "What is the difference between 'active' and 'latent' pain points?",
      optionA: "Active pains hurt users constantly; latent pains only occur occasionally",
      optionB: "Active pains are ones users are currently seeking solutions for; latent pains exist but users aren't yet aware they have them",
      optionC: "Active pains are known by the product team; latent pains are discovered through user research",
      optionD: "Active pains affect all users; latent pains only affect power users",
      correctOption: "b",
      explanation: "Active pain drives fast adoption (users are already looking for a solution). Latent pain creates new markets (users didn't know they needed it). WhatsApp voice notes solved a latent pain — users didn't know they wanted async audio until they used it. Both are valuable but require different discovery methods.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "Pain Points", levelNumber: 2,
      question: "Why are 'root pains' more valuable to solve than 'surface pains'?",
      optionA: "Root pains affect more users and are therefore higher priority",
      optionB: "Surface pains are the symptom; root pains are the cause — solving the root creates deeper, more durable value and emotional attachment",
      optionC: "Root pains are easier to identify through quantitative data",
      optionD: "Surface pains can be solved through UI improvements; root pains require new features",
      correctOption: "b",
      explanation: "WhatsApp solved the root pain (isolation from loved ones across borders) not just the surface pain (SMS costs). Products that only address surface pain get replaced when a cheaper solution appears. Products that address root pain create deep loyalty — users stay even when alternatives emerge.",
      pointsReward: 15, displayOrder: 1,
    },

    // User Interviews L2
    {
      conceptName: "User Interviews", levelNumber: 2,
      question: "What does the TEDW technique help you achieve in user interviews?",
      optionA: "It structures your interview so all four sections are covered in equal time",
      optionB: "It replaces the need for a discussion guide by providing a universal interview framework",
      optionC: "It prompts users to share concrete past episodes rather than hypothetical preferences, producing more reliable data",
      optionD: "It helps you analyse interview recordings by categorising responses into four types",
      correctOption: "c",
      explanation: "TEDW (Tell me about a time, Explain what you mean, Describe what happened, Walk me through it) are prompts that extract real episodes from memory. Past behaviour predicts future behaviour far better than 'would you use this feature?' questions, which suffer from social desirability bias.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "User Interviews", levelNumber: 2,
      question: "WhatsApp Communities was built based on interview insights about group admins. What pattern did interviews surface?",
      optionA: "Admins wanted to monetise their communities through WhatsApp",
      optionB: "Admins were frustrated by the difficulty of coordinating across multiple separate groups for the same community",
      optionC: "Admins wanted better moderation tools to remove spam from group chats",
      optionD: "Admins preferred one-to-one conversations over group messaging",
      correctOption: "b",
      explanation: "Interviews revealed the coordination pain: managing 5 separate groups for a school parents' community, a church congregation, or a neighbourhood was genuinely painful. The insight — groups need a parent container — came directly from watching how admins actually behaved, not from asking 'do you want a Communities feature?'",
      pointsReward: 15, displayOrder: 1,
    },

    // User Story Mapping L2
    {
      conceptName: "User Story Mapping", levelNumber: 2,
      question: "What does a 'swimming lane' in an advanced story map represent?",
      optionA: "A time-boxed sprint of stories that the team will complete",
      optionB: "A separate horizontal row for a different user role, showing their parallel journey through the same product feature",
      optionC: "A column of stories grouped by technical complexity",
      optionD: "A colour-coded track for stories that are high-risk and need extra review",
      correctOption: "b",
      explanation: "When a feature serves multiple user types simultaneously (e.g. merchants AND customers in WhatsApp Catalogues), swimming lanes show each user's journey in parallel. This reveals dependencies: you can't ship customer browsing without merchant catalogues — the lane structure makes that dependency visible.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "User Story Mapping", levelNumber: 2,
      question: "Why is a user story map described as 'a conversation tool, not a documentation artefact'?",
      optionA: "Story maps are too informal to serve as official documentation",
      optionB: "The value is in the shared understanding built during the mapping session — the physical map is a byproduct, not the goal",
      optionC: "Story maps become outdated too quickly to be useful as documentation",
      optionD: "Story maps should only be shared verbally, not written down",
      correctOption: "b",
      explanation: "A team that maps together builds shared mental models — they understand the whole journey, not just their individual tickets. The map captures that understanding, but the map alone without the conversation is just pictures. This is why story mapping workshops are more valuable than story maps created by one person and handed to a team.",
      pointsReward: 15, displayOrder: 1,
    },

    // North Star Metric L2
    {
      conceptName: "North Star Metric", levelNumber: 2,
      question: "What is a 'guardrail metric' in the context of North Star Metrics?",
      optionA: "A secondary metric that tracks the North Star over time",
      optionB: "A counter-metric that prevents the North Star from being gamed without delivering real value",
      optionC: "A metric that triggers an alert when the North Star drops below a threshold",
      optionD: "A leading indicator that predicts future North Star performance",
      correctOption: "b",
      explanation: "WhatsApp's 'messages sent per day' NSM could be inflated by spam bots. A guardrail metric like 'conversations with at least one reply' ensures the messages represent genuine human communication. Guardrails prevent optimisation-at-the-expense-of-value — a critical safeguard as NSMs are tied to incentives.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "North Star Metric", levelNumber: 2,
      question: "Why did WhatsApp need to change its North Star when launching WhatsApp Business?",
      optionA: "The original NSM was too difficult to measure at scale",
      optionB: "Business messages serve a different value exchange than personal messages — a single metric couldn't capture both accurately",
      optionC: "Regulators required separate metrics for consumer and business products",
      optionD: "The original NSM was already too high and no longer useful as a growth signal",
      correctOption: "b",
      explanation: "A North Star must capture the core value exchange. Personal messaging NSM = 'messages sent' (communication value). Business messaging NSM = 'business conversations resulting in transactions' (commercial value). Using one metric for both would make it impossible to know if either was actually working.",
      pointsReward: 15, displayOrder: 1,
    },

    // Pirate Metrics L2
    {
      conceptName: "Pirate Metrics (AARRR)", levelNumber: 2,
      question: "What is the key advantage of analysing AARRR metrics by cohort rather than in aggregate?",
      optionA: "Cohort analysis is faster to compute than aggregate analysis",
      optionB: "Aggregate data hides cohort-specific problems — a new acquisition channel might have great Acquisition but terrible Retention, invisible in aggregate",
      optionC: "Cohort analysis allows you to compare different geographies simultaneously",
      optionD: "Aggregate AARRR metrics are always inflated by historical data",
      correctOption: "b",
      explanation: "Aggregate funnel data can show healthy overall metrics while masking a broken new acquisition channel. Cohort analysis tracks groups of users who joined in the same period, revealing whether your recent changes are working for new users — not just legacy users who are carrying the aggregate numbers.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "Pirate Metrics (AARRR)", levelNumber: 2,
      question: "What was WhatsApp's Activation 'hack' in 2010 and which AARRR problem did it solve?",
      optionA: "They sent push notification reminders — solving the Retention problem for inactive users",
      optionB: "They sent SMS invites to contacts of new users — solving the cold-start Activation problem for users who had no WhatsApp contacts yet",
      optionC: "They offered a free year of service — solving the Revenue friction in the Conversion step",
      optionD: "They launched a referral programme — solving the Referral bottleneck",
      correctOption: "b",
      explanation: "New users were activating (signing up) but not sending first messages because they had no contacts on WhatsApp yet. Sending SMS invites seeded their network artificially, turning a dead app into one with immediate conversations — an Activation fix that bootstrapped the network effect.",
      pointsReward: 15, displayOrder: 1,
    },

    // Retention L2
    {
      conceptName: "Retention", levelNumber: 2,
      question: "WhatsApp's 'resurrection mechanic' brings dormant users back. What triggers it?",
      optionA: "Automated push notifications sent after 7 days of inactivity",
      optionB: "A contact who is already active adds the dormant user to a new group, generating a genuinely useful notification",
      optionC: "WhatsApp sends a personalised email summarising missed messages",
      optionD: "The app shows a badge count accumulating while the user is inactive",
      correctOption: "b",
      explanation: "Social triggers — someone else's activity pulling you back — are far more powerful than automated re-engagement. When a family member adds you to a group, you return because you're genuinely needed, not because an algorithm decided it was time to push you. Products with strong social resurrection mechanics have structurally higher long-term retention.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "Retention", levelNumber: 2,
      question: "Why is WhatsApp's D1 retention exceptionally high compared to most apps?",
      optionA: "WhatsApp sends aggressive push notifications in the first 24 hours after install",
      optionB: "New users almost always receive a message from an existing contact within their first hour, creating an immediate value experience",
      optionC: "WhatsApp's onboarding tutorial is highly effective at teaching users the core features",
      optionD: "WhatsApp offers new users a 30-day free trial of premium features",
      correctOption: "b",
      explanation: "The social network bootstraps immediate retention. Your contacts know you're on WhatsApp (they get notified) and reach out. This 'welcome moment' — driven by other users, not the product — is the most powerful D1 retention mechanism possible. Products that engineer social welcome moments see dramatically better early retention.",
      pointsReward: 15, displayOrder: 1,
    },

    // A/B Testing L2
    {
      conceptName: "A/B Testing", levelNumber: 2,
      question: "What is the key lesson from building a hypothesis before running an A/B test?",
      optionA: "Hypotheses ensure your test reaches statistical significance faster",
      optionB: "A result without a theory is not generalisable — you need a 'why' to turn test results into reusable product principles",
      optionC: "Regulators require hypotheses to be documented before experiments",
      optionD: "Hypotheses prevent the engineering team from building the wrong variant",
      correctOption: "b",
      explanation: "When Meta's WhatsApp team discovered that reducing required fields improved onboarding completion, the hypothesis turned the result into a principle: 'every required field costs 8% completion'. That principle was applied across all WhatsApp onboarding flows — far more valuable than a single A/B win.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "A/B Testing", levelNumber: 2,
      question: "What did WhatsApp's notification permission copy testing across 12 markets reveal?",
      optionA: "Emoji in copy increased permission grant rates by 23%",
      optionB: "Localised copy (written natively per market) outperformed translated global copy by 12%",
      optionC: "Users in all markets preferred short copy over long explanations",
      optionD: "Permission grant rates were identical across markets, suggesting copy doesn't matter",
      correctOption: "b",
      explanation: "Localisation strategy is a product decision, not just a translation task. The A/B result that localised copy outperforms translated copy by 12% — replicated across 12 markets — changed WhatsApp's entire approach to localisation, affecting far more than just one notification prompt.",
      pointsReward: 15, displayOrder: 1,
    },

    // ICE Scoring L2
    {
      conceptName: "ICE Scoring", levelNumber: 2,
      question: "Why might ICE scoring unfairly penalise infrastructure investments?",
      optionA: "Infrastructure has no measurable Impact score",
      optionB: "Infrastructure scores low on Ease and has low short-term Impact — but it's the foundation that unblocks high-ICE features later, and ICE doesn't model dependencies",
      optionC: "Infrastructure work should not be scored using ICE — it belongs on a separate technical roadmap",
      optionD: "ICE scoring is equally valid for infrastructure and feature work",
      correctOption: "b",
      explanation: "ICE is a same-scale comparison tool, which breaks down when comparing features with infrastructure. WhatsApp's multi-device support would score poorly on ICE (hard, uncertain) but it was strategically necessary — it unblocked several future high-ICE features. Infrastructure needs a separate evaluation track.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "ICE Scoring", levelNumber: 2,
      question: "What is the real value of ICE scoring if the numbers themselves are subjective?",
      optionA: "ICE provides an objective score that removes bias from prioritisation decisions",
      optionB: "The numbers force explicit scoring, which surfaces disagreements about assumptions that are worth having as a team",
      optionC: "ICE scoring satisfies stakeholder requests for data-driven prioritisation",
      optionD: "The aggregated ICE scores create an auditable trail for product decisions",
      correctOption: "b",
      explanation: "When two PMs score Impact differently, that difference reveals a disagreement about the product strategy — not a math problem. The conversation that disagreement forces is the real value. ICE is a disagreement-surfacing tool as much as a prioritisation tool.",
      pointsReward: 15, displayOrder: 1,
    },

    // MoSCoW L2
    {
      conceptName: "MoSCoW Method", levelNumber: 2,
      question: "What is 'Must Have creep' and how does it undermine the MoSCoW method?",
      optionA: "A gradual increase in the number of Must Have features as the project progresses, bloating the MVP scope",
      optionB: "Stakeholders labelling features as Must Have when they are actually Should Haves, making the category meaningless and scope impossible to cut",
      optionC: "The tendency for Must Have features to become more complex during development",
      optionD: "Engineers adding technical Must Haves without PM approval",
      correctOption: "b",
      explanation: "Must Have creep happens when stakeholders are not held to the standard question: 'What happens if we launch without this?' If the answer isn't 'the product fails or harms users', it's not a Must Have. Without this discipline, everything becomes Must Have and the framework loses its prioritisation power.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "MoSCoW Method", levelNumber: 2,
      question: "Why is 'Won't Have' better than 'Not a priority' or 'Rejected'?",
      optionA: "Won't Have is a more polite way to decline stakeholder requests",
      optionB: "Won't Have is always qualified with 'for this release', signalling the item may be revisited — preserving trust while maintaining focus",
      optionC: "Won't Have items are tracked separately for future roadmap planning",
      optionD: "Won't Have is a technical term that carries legal clarity in product contracts",
      correctOption: "b",
      explanation: "The time-bound nature of Won't Have is critical for stakeholder relationships. Saying 'won't have in this release, could be a Should Have in the next' is honest about trade-offs without permanently closing the door. This preserves trust — stakeholders know their ideas haven't been discarded, just deferred.",
      pointsReward: 15, displayOrder: 1,
    },

    // OKRs L2
    {
      conceptName: "OKRs", levelNumber: 2,
      question: "What was wrong with WhatsApp Business's initial Key Result of 'onboard 100K businesses'?",
      optionA: "The number was too low — it should have been 1 million",
      optionB: "It measured output (sign-ups) rather than outcome — 60% of those businesses sent zero messages, meaning the KR was hit without delivering real value",
      optionC: "It was too difficult to measure accurately across different markets",
      optionD: "It conflicted with Meta's revenue KRs for the same period",
      correctOption: "b",
      explanation: "Output KRs (onboarded businesses) can be achieved without delivering value — a classic OKR failure mode. The revised KR ('businesses with 10+ conversations per month') measured whether businesses were actually using WhatsApp successfully, which changed the entire activation strategy.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "OKRs", levelNumber: 2,
      question: "What does a healthy OKR achievement rate look like, and why?",
      optionA: "100% — all OKRs should be achievable if set correctly",
      optionB: "Around 70% — the 30% miss rate signals the OKRs were appropriately ambitious, not sandbagged",
      optionC: "50% — OKRs should be roughly equal probability bets",
      optionD: "As high as possible — consistently missing OKRs demoralises teams",
      correctOption: "b",
      explanation: "The 70% guideline (from Google's OKR model) ensures OKRs serve their purpose: being aspirational targets that stretch teams, not guaranteed deliverables. If you hit 100% consistently, your OKRs are sandbagged — set below what's achievable. The 30% miss is intentional signal that you aimed high.",
      pointsReward: 15, displayOrder: 1,
    },

    // Now-Next-Later L2
    {
      conceptName: "Now-Next-Later Roadmap", levelNumber: 2,
      question: "When should 'Next' items be reviewed, and why?",
      optionA: "Quarterly — Next items are far enough out that they don't need frequent attention",
      optionB: "Monthly — enough time passes for priorities to shift while Next items are still in the planning window where changes can be absorbed",
      optionC: "Weekly — same cadence as Now items to ensure alignment",
      optionD: "Only when a major strategic change occurs",
      correctOption: "b",
      explanation: "The monthly cadence for Next items balances stability (teams need time to plan) with responsiveness (priorities shift on a monthly timescale in fast-moving products). Weekly changes would create chaos; quarterly reviews would let outdated priorities persist too long.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "Now-Next-Later Roadmap", levelNumber: 2,
      question: "When Apple announced iOS 16 notification changes, how did a Now-Next-Later format help WhatsApp respond?",
      optionA: "The format was rigid and slowed down the response — they needed a fixed-date roadmap instead",
      optionB: "The format absorbed the disruption: features dependent on notification delivery moved to Later; notification settings UI moved to Now — no crisis, just reprioritisation",
      optionC: "The format provided a mechanism to escalate to Apple for an exemption",
      optionD: "Now-Next-Later couldn't handle the change; they had to create a separate incident roadmap",
      correctOption: "b",
      explanation: "The absence of committed dates is a feature, not a bug, in fluid environments. When external disruptions hit, Now-Next-Later roadmaps can be updated in one pass — moving items between buckets — without breaking any dated commitments or requiring stakeholder renegotiations.",
      pointsReward: 15, displayOrder: 1,
    },

    // Moats & Defensibility L2
    {
      conceptName: "Moats & Defensibility", levelNumber: 2,
      question: "How did WhatsApp respond to the EU's Digital Markets Act (DMA) threatening its network effect moat?",
      optionA: "WhatsApp lobbied to be excluded from the DMA's interoperability requirements",
      optionB: "They invested in new moats — deeper Meta ecosystem integrations — before interoperability requirements forced openness",
      optionC: "WhatsApp accepted the moat erosion and focused on feature innovation to retain users",
      optionD: "They launched a competing closed-ecosystem product to serve markets outside EU regulation",
      correctOption: "b",
      explanation: "Proactive moat-building is the appropriate response to moat erosion threats. Waiting for regulation to take effect and then scrambling is reactive. WhatsApp's strategic response was to build Meta ecosystem integration moats (ad targeting, commerce, business tools) that competitors couldn't replicate even if interoperability forced openness.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "Moats & Defensibility", levelNumber: 2,
      question: "What does the concept of 'layered moats' mean in the context of WhatsApp's strategy?",
      optionA: "Building the same moat in multiple markets simultaneously",
      optionB: "Building successive moats over time so that as one is threatened, others are already in place — defence in depth",
      optionC: "Creating legal barriers (patents, trademarks) to reinforce technical moats",
      optionD: "Layering multiple product features to create a combined moat effect",
      correctOption: "b",
      explanation: "WhatsApp's moat timeline — network effect (2009) → switching costs (2014) → trust/encryption (2016) → platform (2018) — shows each layer being added before the previous one was threatened. By the time competitors could breach the network effect moat, switching costs and trust moats were already deeply established.",
      pointsReward: 15, displayOrder: 1,
    },

    // Platform Thinking L2
    {
      conceptName: "Platform Thinking", levelNumber: 2,
      question: "Why did WhatsApp tighten its Business API onboarding despite the short-term growth cost?",
      optionA: "Regulatory pressure required stricter verification of businesses using the API",
      optionB: "Too-open access led to spam that damaged consumer trust — the platform's most important asset",
      optionC: "Tighter onboarding reduced infrastructure costs from illegitimate API usage",
      optionD: "Meta's enterprise sales team required a more controlled onboarding process",
      correctOption: "b",
      explanation: "Platform governance requires protecting all sides of the platform. Consumer trust is the foundation of WhatsApp's entire value — without it, businesses have no one to reach. Allowing spam to erode consumer experience would have destroyed the platform's value for legitimate businesses too.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "Platform Thinking", levelNumber: 2,
      question: "What are the four dimensions of platform governance?",
      optionA: "Security, privacy, compliance, and moderation",
      optionB: "Access rules, interaction rules, pricing rules, and quality rules",
      optionC: "User acquisition, monetisation, retention, and referral",
      optionD: "Feature development, API design, documentation, and partner management",
      correctOption: "b",
      explanation: "Access rules (who can join), interaction rules (what's allowed), pricing rules (how value is captured), and quality rules (what gets removed) together determine whether a platform creates a virtuous or adversarial ecosystem. Getting all four right is the challenge of platform governance.",
      pointsReward: 15, displayOrder: 1,
    },

    // Product Vision L2
    {
      conceptName: "Product Vision", levelNumber: 2,
      question: "How does the 'future press release' technique help test whether a product vision is working?",
      optionA: "It creates marketing copy that can be used to validate vision with potential users",
      optionB: "If your current decisions wouldn't generate the desired future headline, your strategy is misaligned with your vision",
      optionC: "It forces the product team to write clearly about their goals for stakeholder communication",
      optionD: "It predicts what media coverage the product will receive at launch",
      correctOption: "b",
      explanation: "The press release test works in both directions: decisions not consistent with the headline reveal strategy-vision misalignment. Visions that allow multiple contradictory strategies are too vague — the test finds this too. It's a strategic coherence check disguised as a writing exercise.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "Product Vision", levelNumber: 2,
      question: "What does Meta's 2021 integration push reveal about product vision at WhatsApp?",
      optionA: "That WhatsApp's vision evolved naturally to include social networking features",
      optionB: "That vision alignment is fragile when original leaders leave — the integration conflicted with WhatsApp's implicit privacy-first vision, causing a visible user backlash",
      optionC: "That users were ready for WhatsApp to become a more integrated social platform",
      optionD: "That product visions should be periodically updated to reflect changing market conditions",
      correctOption: "b",
      explanation: "Jan Koum and Brian Acton (who had upheld the vision) had both left. Without that leadership, Meta pushed integrations that conflicted with WhatsApp's implicit vision. The user backlash was a vision-alignment problem made visible — proving that visions aren't self-enforcing; they require champions.",
      pointsReward: 15, displayOrder: 1,
    },

    // Competitive Analysis L2
    {
      conceptName: "Competitive Analysis", levelNumber: 2,
      question: "What is 'trajectory analysis' in competitive analysis?",
      optionA: "Plotting your product's market share growth against competitors over time",
      optionB: "Tracking competitor release cadences and acquisitions to predict where they'll be in 12–18 months, rather than just where they are today",
      optionC: "Analysing which market segments competitors are targeting and where they're growing fastest",
      optionD: "Benchmarking product performance metrics against industry averages",
      correctOption: "b",
      explanation: "The dangerous competitor is not where they are today but where they'll be next year. WhatsApp's failure to track Telegram's trajectory meant they were perpetually reacting to features Telegram shipped 12 months earlier. Trajectory analysis — watching release cadence and strategic moves — enables proactive response.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "Competitive Analysis", levelNumber: 2,
      question: "How did WhatsApp counter-position against Signal's privacy advantage in 2020?",
      optionA: "They matched Signal's privacy features exactly to eliminate the differentiation",
      optionB: "They emphasised network size — 'Signal has privacy, we have privacy AND 2 billion people you know' — turning size into the counter-argument",
      optionC: "They acquired Signal to prevent it from growing further",
      optionD: "They lobbied regulators to require all apps to meet the same encryption standard",
      correctOption: "b",
      explanation: "Counter-positioning is choosing a different dimension to compete on rather than matching the competitor feature-for-feature. WhatsApp couldn't out-Signal Signal on privacy; they could out-network Signal on network size. Effective competitive analysis identifies which dimensions you can win on — not just which dimensions exist.",
      pointsReward: 15, displayOrder: 1,
    },

    // Distribution Strategy L2
    {
      conceptName: "Distribution Strategy", levelNumber: 2,
      question: "What is a 'distribution leverage point' and why is finding one more valuable than having many channels?",
      optionA: "A leverage point is the highest-revenue distribution channel in your portfolio",
      optionB: "A small-input, large-output mechanism — one feature or action that causes the entire distribution flywheel to turn faster than any other channel combination",
      optionC: "A strategic partnership with a distribution partner who has large existing reach",
      optionD: "A paid advertising channel with unusually low customer acquisition cost",
      correctOption: "b",
      explanation: "WhatsApp's contact sync was a leverage point: one well-built feature made the entire word-of-mouth engine compound automatically. Many mediocre distribution channels require constant investment; one leverage point creates self-sustaining distribution. Finding and doubling down on leverage beats diversifying across many weak channels.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "Distribution Strategy", levelNumber: 2,
      question: "How did WhatsApp Web (2015) function as a distribution strategy expansion?",
      optionA: "It replaced the mobile app for users who preferred desktop, reducing app store dependence",
      optionB: "It opened a new distribution surface (desktop) that brought WhatsApp to users who hadn't adopted it on mobile, expanding the reachable network",
      optionC: "It served as an enterprise distribution channel, enabling WhatsApp to compete with Slack for business users",
      optionD: "It increased app store ratings by giving power users a companion experience",
      correctOption: "b",
      explanation: "New distribution surfaces expand the reachable user pool. Desktop-first users who hadn't adopted mobile WhatsApp could now access it at their computers. Each new surface brings new users into the network, which increases the value for existing users — a distribution decision with network effect multiplier.",
      pointsReward: 15, displayOrder: 1,
    },

    // Viral Loops L2
    {
      conceptName: "Viral Loops", levelNumber: 2,
      question: "Why does cycle time matter as much as viral coefficient for growth speed?",
      optionA: "Cycle time determines how much the product costs to support per viral loop iteration",
      optionB: "A coefficient of 1.2 with a 90-day cycle time grows far slower than the same coefficient with a 3-day cycle — the same loop turning more frequently compounds faster",
      optionC: "Cycle time affects the quality of referred users, not just growth speed",
      optionD: "Shorter cycle times increase the viral coefficient by creating more urgency",
      correctOption: "b",
      explanation: "Viral growth = coefficient × loop iterations per period. WhatsApp's loop completed in under 24 hours (install → contact notification → first reply), meaning the loop turned hundreds of times per year. That cycle time, combined with a coefficient >1, produced the explosive growth that overwhelmed servers.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "Viral Loops", levelNumber: 2,
      question: "How did WhatsApp's delivery tick system (grey → double grey → blue) shorten the viral cycle time?",
      optionA: "It reduced message delivery delays, making conversations feel more real-time",
      optionB: "It reduced uncertainty about whether contacts had WhatsApp — confirmed delivery signalled they were on the platform, accelerating the 'invite others' conversion step",
      optionC: "It gave users a reason to check the app more frequently, increasing DAU",
      optionD: "It served as a quality signal that attracted premium users to the platform",
      correctOption: "b",
      explanation: "Uncertainty kills conversion. When you weren't sure if your message was delivered, you might doubt whether your contact was on WhatsApp. The delivery confirmation removed that doubt — 'they're on WhatsApp, they got my message' — accelerating the word-of-mouth loop. Tick system = viral cycle time optimisation.",
      pointsReward: 15, displayOrder: 1,
    },

    // Product-Led Growth L2
    {
      conceptName: "Product-Led Growth", levelNumber: 2,
      question: "What is a 'Product Qualified Lead' (PQL) and why is it useful in PLG?",
      optionA: "A user who has passed a quality score threshold and is eligible for premium features",
      optionB: "A user who has reached the activation moment, signalling they've experienced value and are likely to convert, expand, or refer",
      optionC: "A lead generated by the product team rather than the sales team",
      optionD: "A metric that qualifies which product features are driving growth",
      correctOption: "b",
      explanation: "PQLs replace Marketing Qualified Leads (MQLs) in PLG companies. Instead of 'downloaded a whitepaper', the signal is 'sent 5 messages' or 'created a group'. These in-product actions reveal genuine value realisation — a far stronger conversion signal than marketing engagement.",
      pointsReward: 15, displayOrder: 0,
    },
    {
      conceptName: "Product-Led Growth", levelNumber: 2,
      question: "How does WhatsApp Business API's conversation-based pricing model reflect PLG principles?",
      optionA: "It reduces the price per message to encourage higher volume usage",
      optionB: "Cost scales with value received — businesses pay more as they have more successful conversations, removing the barrier to entry while aligning monetisation with delivered value",
      optionC: "It mirrors competitor pricing to ensure WhatsApp stays competitive",
      optionD: "It creates a predictable revenue stream for Meta by tying pricing to conversation volume",
      correctOption: "b",
      explanation: "PLG pricing should remove barriers to starting and scale with value delivered. Free to start, pay as you grow — the pricing model itself is a growth mechanism. Businesses that have value from WhatsApp conversations pay more; those that don't, don't. This aligns Meta's incentives perfectly with customer success.",
      pointsReward: 15, displayOrder: 1,
    },
  ];

  const mcqInserts = mcqDefs.map((m) => ({
    conceptLevelId: levelLookup[`${m.conceptName}-${m.levelNumber}`]!,
    question: m.question,
    optionA: m.optionA,
    optionB: m.optionB,
    optionC: m.optionC,
    optionD: m.optionD,
    correctOption: m.correctOption,
    explanation: m.explanation,
    pointsReward: m.pointsReward,
    displayOrder: m.displayOrder,
  }));

  await db.insert(mcqsTable).values(mcqInserts);
  console.log("Created MCQs:", mcqInserts.length);

  // ── Resources — 100% Lenny's Newsletter & Podcast only ──────────
  const resourceDefs: Array<{
    title: string;
    url: string;
    type: "newsletter" | "podcast" | "article" | "video" | "book";
    author: string;
  }> = [
    // Generic Lenny landing pages (used as default refs for all concepts)
    { title: "Lenny's Newsletter", url: "https://www.lennysnewsletter.com", type: "newsletter", author: "Lenny Rachitsky" },
    { title: "Lenny's Podcast", url: "https://www.lennyspodcast.com", type: "podcast", author: "Lenny Rachitsky" },
    // Verified working Lenny newsletter articles
    { title: "What it feels like when you've found Product-Market Fit", url: "https://www.lennysnewsletter.com/p/what-it-feels-like-when-youve-found", type: "newsletter", author: "Lenny Rachitsky" },
    { title: "How Duolingo reignited user growth", url: "https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth", type: "newsletter", author: "Jorge Mazal (Lenny's Newsletter)" },
    { title: "MVP and Prototyping", url: "https://www.youtube.com/watch?v=gLFZNzeylCc", type: "video", author: "Lenny Rachitsky" },
    { title: "Everyone should be using Claude Code more", url: "https://www.lennysnewsletter.com/p/everyone-should-be-using-claude-code", type: "newsletter", author: "Lenny Rachitsky" },
    { title: "An AI glossary for product managers", url: "https://www.lennysnewsletter.com/p/an-ai-glossary", type: "newsletter", author: "Lenny Rachitsky" },
    // Verified working Lenny podcast episodes
    { title: "The AI paradox | Dan Shipper", url: "https://www.lennysnewsletter.com/p/the-ai-paradox-dan-shipper", type: "podcast", author: "Lenny Rachitsky & Dan Shipper" },
    { title: "AI hardware boom | Caitlin Kalinowski", url: "https://www.lennysnewsletter.com/p/why-were-at-the-beginning-of-the", type: "podcast", author: "Lenny Rachitsky & Caitlin Kalinowski" },
    { title: "Build a company that withstands any era | Eric Ries", url: "https://www.lennysnewsletter.com/p/how-to-build-a-company-that-withstands", type: "podcast", author: "Lenny Rachitsky & Eric Ries" },
    // User-provided verified links
    { title: "Jobs-To-Be-Done with Clay Christensen", url: "https://www.youtube.com/watch?v=xQV7HVyAJjc", type: "video", author: "Lenny Rachitsky & Clay Christensen" },
    { title: "Network Effects Explained", url: "https://www.youtube.com/watch?v=bhnfZhJWCWY", type: "video", author: "Lenny Rachitsky" },
    { title: "User Personas Deep Dive", url: "https://www.youtube.com/watch?v=L6RKi9ZvkT4", type: "video", author: "Lenny Rachitsky" },
    { title: "Identifying Pain Points", url: "https://www.youtube.com/watch?v=B6Dt1sgGmLI", type: "video", author: "Lenny Rachitsky" },
    { title: "Community wisdom: leaving your job", url: "https://www.lennysnewsletter.com/p/-community-wisdom-leaving-your-job", type: "newsletter", author: "Lenny Rachitsky" },
    { title: "User Story Mapping Guide", url: "https://www.youtube.com/watch?v=aQHIegIaqFQ", type: "video", author: "Lenny Rachitsky" },
    { title: "Choosing your North Star Metric", url: "https://www.lennysnewsletter.com/p/choosing-your-north-star-metric", type: "newsletter", author: "Lenny Rachitsky" },
    { title: "The most important bottom-up SaaS metric", url: "https://www.lennysnewsletter.com/p/the-most-important-bottom-up-saas-69d", type: "newsletter", author: "Lenny Rachitsky" },
    { title: "A/B Testing for Product Managers", url: "https://www.youtube.com/watch?v=hEzpiDuYFoE", type: "video", author: "Lenny Rachitsky" },
    // Roadmap & Prioritisation
    { title: "ICE Scoring Framework", url: "https://www.youtube.com/watch?v=VjJ6xcv7e8s", type: "video", author: "Lenny Rachitsky" },
    { title: "MoSCoW Method Explained", url: "https://www.youtube.com/watch?v=pm4GbSRMElc", type: "video", author: "Lenny Rachitsky" },
    { title: "OKRs for Product Teams", url: "https://www.youtube.com/watch?v=kvkL18Ue0dE", type: "video", author: "Lenny Rachitsky" },
    { title: "Now-Next-Later Roadmapping", url: "https://www.youtube.com/watch?v=W3cvqPCGcck&t=1500s", type: "video", author: "Lenny Rachitsky" },
    // Product Strategy
    { title: "Moats & Defensibility", url: "https://www.youtube.com/watch?v=-7Yol5vX5xw", type: "video", author: "Lenny Rachitsky" },
    { title: "Platform Thinking", url: "https://www.youtube.com/watch?v=B26CwKm5C1k", type: "video", author: "Lenny Rachitsky" },
    { title: "Product Vision Crafting", url: "https://www.youtube.com/watch?v=tBPTwUmaxDs", type: "video", author: "Lenny Rachitsky" },
    { title: "Competitive Analysis", url: "https://www.youtube.com/watch?v=WFLH8Af2f30", type: "video", author: "Lenny Rachitsky" },
    // Go-To-Market
    { title: "Distribution Strategy", url: "https://www.youtube.com/watch?v=6qAB6aUMIeA", type: "video", author: "Lenny Rachitsky" },
    { title: "Viral Loops", url: "https://www.youtube.com/watch?v=bhnfZhJWCWY", type: "video", author: "Lenny Rachitsky" },
  ];

  const resources = await db
    .insert(resourcesTable)
    .values(resourceDefs)
    .returning();

  console.log("Created resources:", resources.length);

  const resourceMap = Object.fromEntries(resources.map((r) => [r.title, r.id]));

  const conceptResourceDefs: Array<{
    conceptName: string;
    levelNumber: number;
    resourceTitle: string;
  }> = [
    // ── Product Frameworks ──
    { conceptName: "Product-Market Fit", levelNumber: 1, resourceTitle: "What it feels like when you've found Product-Market Fit" },
    { conceptName: "Product-Market Fit", levelNumber: 2, resourceTitle: "What it feels like when you've found Product-Market Fit" },
    { conceptName: "Jobs-To-Be-Done", levelNumber: 1, resourceTitle: "Jobs-To-Be-Done with Clay Christensen" },
    { conceptName: "Jobs-To-Be-Done", levelNumber: 2, resourceTitle: "Jobs-To-Be-Done with Clay Christensen" },
    { conceptName: "MVP", levelNumber: 1, resourceTitle: "MVP and Prototyping" },
    { conceptName: "MVP", levelNumber: 2, resourceTitle: "MVP and Prototyping" },
    { conceptName: "Network Effects", levelNumber: 1, resourceTitle: "Network Effects Explained" },
    { conceptName: "Network Effects", levelNumber: 2, resourceTitle: "Network Effects Explained" },

    // ── User Research ──
    { conceptName: "User Personas", levelNumber: 1, resourceTitle: "User Personas Deep Dive" },
    { conceptName: "User Personas", levelNumber: 2, resourceTitle: "User Personas Deep Dive" },
    { conceptName: "Pain Points", levelNumber: 1, resourceTitle: "Identifying Pain Points" },
    { conceptName: "Pain Points", levelNumber: 2, resourceTitle: "Identifying Pain Points" },
    { conceptName: "User Interviews", levelNumber: 1, resourceTitle: "Community wisdom: leaving your job" },
    { conceptName: "User Interviews", levelNumber: 2, resourceTitle: "Community wisdom: leaving your job" },
    { conceptName: "User Story Mapping", levelNumber: 1, resourceTitle: "User Story Mapping Guide" },
    { conceptName: "User Story Mapping", levelNumber: 2, resourceTitle: "User Story Mapping Guide" },

    // ── Metrics & Analytics ──
    { conceptName: "Retention", levelNumber: 1, resourceTitle: "How Duolingo reignited user growth" },
    { conceptName: "Retention", levelNumber: 2, resourceTitle: "How Duolingo reignited user growth" },
    { conceptName: "North Star Metric", levelNumber: 1, resourceTitle: "Choosing your North Star Metric" },
    { conceptName: "North Star Metric", levelNumber: 2, resourceTitle: "Choosing your North Star Metric" },
    { conceptName: "Pirate Metrics (AARRR)", levelNumber: 1, resourceTitle: "The most important bottom-up SaaS metric" },
    { conceptName: "Pirate Metrics (AARRR)", levelNumber: 2, resourceTitle: "The most important bottom-up SaaS metric" },
    { conceptName: "A/B Testing", levelNumber: 1, resourceTitle: "A/B Testing for Product Managers" },
    { conceptName: "A/B Testing", levelNumber: 2, resourceTitle: "A/B Testing for Product Managers" },

    // ── Roadmap & Prioritisation ──
    { conceptName: "ICE Scoring", levelNumber: 1, resourceTitle: "ICE Scoring Framework" },
    { conceptName: "ICE Scoring", levelNumber: 2, resourceTitle: "ICE Scoring Framework" },
    { conceptName: "MoSCoW Method", levelNumber: 1, resourceTitle: "MoSCoW Method Explained" },
    { conceptName: "MoSCoW Method", levelNumber: 2, resourceTitle: "MoSCoW Method Explained" },
    { conceptName: "OKRs", levelNumber: 1, resourceTitle: "OKRs for Product Teams" },
    { conceptName: "OKRs", levelNumber: 2, resourceTitle: "OKRs for Product Teams" },
    { conceptName: "Now-Next-Later Roadmap", levelNumber: 1, resourceTitle: "Now-Next-Later Roadmapping" },
    { conceptName: "Now-Next-Later Roadmap", levelNumber: 2, resourceTitle: "Now-Next-Later Roadmapping" },

    // ── Product Strategy ──
    { conceptName: "Moats & Defensibility", levelNumber: 1, resourceTitle: "Moats & Defensibility" },
    { conceptName: "Moats & Defensibility", levelNumber: 2, resourceTitle: "Moats & Defensibility" },
    { conceptName: "Platform Thinking", levelNumber: 1, resourceTitle: "Platform Thinking" },
    { conceptName: "Platform Thinking", levelNumber: 2, resourceTitle: "Platform Thinking" },
    { conceptName: "Product Vision", levelNumber: 1, resourceTitle: "Product Vision Crafting" },
    { conceptName: "Product Vision", levelNumber: 2, resourceTitle: "Product Vision Crafting" },
    { conceptName: "Competitive Analysis", levelNumber: 1, resourceTitle: "Competitive Analysis" },
    { conceptName: "Competitive Analysis", levelNumber: 2, resourceTitle: "Competitive Analysis" },

    // ── Go-To-Market ──
    { conceptName: "Distribution Strategy", levelNumber: 1, resourceTitle: "Distribution Strategy" },
    { conceptName: "Distribution Strategy", levelNumber: 2, resourceTitle: "Distribution Strategy" },
    { conceptName: "Viral Loops", levelNumber: 1, resourceTitle: "Viral Loops" },
    { conceptName: "Viral Loops", levelNumber: 2, resourceTitle: "Viral Loops" },
    { conceptName: "Product-Led Growth", levelNumber: 1, resourceTitle: "How Duolingo reignited user growth" },
    { conceptName: "Product-Led Growth", levelNumber: 2, resourceTitle: "How Duolingo reignited user growth" },
  ];

  const crInserts = conceptResourceDefs
    .filter(
      (cr) =>
        levelLookup[`${cr.conceptName}-${cr.levelNumber}`] &&
        resourceMap[cr.resourceTitle],
    )
    .map((cr) => ({
      conceptLevelId: levelLookup[`${cr.conceptName}-${cr.levelNumber}`]!,
      resourceId: resourceMap[cr.resourceTitle]!,
    }));

  await db.insert(conceptResourcesTable).values(crInserts);
  console.log("Created concept resources:", crInserts.length);

  // ── Badges — one per branch at level 1 ───────────────────────────────────
  const badgeDefs: Array<{
    branchName: string;
    name: string;
    description: string;
    levelRequired: number;
  }> = [
    { branchName: "Product Frameworks", name: "Framework Apprentice", description: "You've mastered the core PM frameworks through WhatsApp's story.", levelRequired: 1 },
    { branchName: "User Research", name: "User Whisperer", description: "You understand how to uncover what users truly need.", levelRequired: 1 },
    { branchName: "Metrics & Analytics", name: "Metric Maven", description: "You know how to measure what truly matters.", levelRequired: 1 },
    { branchName: "Roadmap & Prioritisation", name: "Prioritisation Pro", description: "You can cut through the noise and focus on what matters most.", levelRequired: 1 },
    { branchName: "Product Strategy", name: "Strategy Thinker", description: "You think in competitive moats and long-term positioning.", levelRequired: 1 },
    { branchName: "Go-To-Market", name: "Launch Pilot", description: "You understand how products reach the people who need them.", levelRequired: 1 },
  ];

  const branchNameMap = Object.fromEntries(branches.map((b) => [b.name, b.id]));

  const badgeInserts = badgeDefs.map((b) => ({
    branchId: branchNameMap[b.branchName]!,
    name: b.name,
    description: b.description,
    levelRequired: b.levelRequired,
  }));

  await db.insert(badgesTable).values(badgeInserts);
  console.log("Created badges:", badgeInserts.length);

  console.log("\nSeeding complete.");
  console.log(`  Products:          1`);
  console.log(`  Branches:          ${branches.length}`);
  console.log(`  Concepts:          ${concepts.length}`);
  console.log(`  Concept levels:    ${levels.length}`);
  console.log(`  MCQs:              ${mcqInserts.length}`);
  console.log(`  Resources:         ${resources.length}`);
  console.log(`  Concept resources: ${crInserts.length}`);
  console.log(`  Badges:            ${badgeInserts.length}`);
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
