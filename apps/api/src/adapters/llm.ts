export interface TranslationRequest {
  sourceText: string;
  sourceLang: string;
  targetLang: string;
  section: "title" | "reflection" | "prayer" | "share_line";
}

export interface GenerateRequest {
  date: string;
  season: string;
  seasonDetail: string;
  dayOfWeek: string;
  translationCode: string;
}

export interface GeneratedDevotion {
  title: string;
  scriptureRef: string;
  scriptureText: string;
  reflection: string;
  prayer: string;
  shareLine: string;
}

export interface LlmAdapter {
  translate(req: TranslationRequest): Promise<string>;
  generate(req: GenerateRequest): Promise<GeneratedDevotion>;
}

// ── Curated seasonal library (fake / dev) ─────────────────────────────────────

type SeasonEntry = Omit<GeneratedDevotion, "scriptureText">;

const SEASONAL_CONTENT: Record<string, SeasonEntry[]> = {
  Advent: [
    {
      title: "Waiting with Open Hands",
      scriptureRef: "Isaiah 40:3-5",
      reflection: `The wilderness is not empty. That is what Isaiah wants us to understand. When we feel furthest from God — when the landscape of our lives is barren and flat — it is precisely there that the highway of the Lord is being prepared.\n\nWaiting is not passive. The ancient world knew this. A watchman on the wall did not sleep; he strained his eyes toward the horizon with every muscle taut. Advent asks us to wait like that — alert, expectant, leaning in.\n\nWe live in a culture allergic to waiting. We fast-forward through commercials, skip intros, demand next-day delivery. The season of Advent is a kind of spiritual resistance. It says: some things are worth waiting for. The coming of Christ — into history, into your present moment, into your future glory — is worth every quiet, restless night.\n\nWhat rough places in your life need making smooth? What valley of despair has been with you so long that you've started to call it home? Isaiah says a voice is crying in that wilderness right now. Prepare the way. The glory of the Lord shall be revealed.\n\nThis Advent, let your waiting become a practice. Carve out even five minutes of stillness each day. Hold your hands open — not grasping, not performing, just open. Let the season do its work in you. The One who is coming is already on His way.`,
      prayer: `Lord, teach me to wait well. In a season full of noise and hurry, slow me down enough to notice You arriving. Prepare in me a straight path — smooth the pride, fill the hollows of fear, and let Your glory be revealed in the ordinary moments of this day. Come, Lord Jesus. I am watching for You. Amen.`,
      shareLine: "Advent is not passive waiting — it is active preparation of the heart.",
    },
    {
      title: "The Promise That Holds",
      scriptureRef: "Micah 5:2",
      reflection: `Bethlehem was nobody's idea of important. It was too small to be counted among the clans of Judah, the prophet tells us — a footnote of a town. And yet God, in a move so like Him it almost makes you laugh, chose exactly that place to send His Son.\n\nThis is the pattern of the Kingdom. The shepherd boy becomes king. The barren woman bears a child. The small, forgotten town becomes the birthplace of salvation. If you feel overlooked — if your life seems too small to matter in any cosmic sense — Micah is writing to you.\n\nThe promise God made through Micah was spoken seven hundred years before it happened. Seven centuries of waiting. Generations were born and died without seeing the fulfillment. And yet the Word held. It has never not held. Every promise God has made remains alive in His keeping, maturing like a good wine, arriving at exactly the right time.\n\nWhat promise are you waiting for today? Perhaps you have almost given up hope — it has been too long, the need too great, the silence too heavy. Bethlehem says: do not give up. The One who was promised to that small, overlooked town knows every small, overlooked corner of your life. He is coming — not to the grand or the powerful, but to the humble and the waiting.\n\nYour Bethlehem moment is being prepared.`,
      prayer: `Father, forgive me for the times I have doubted Your promises because they took longer than I expected. Renew my trust today. You who chose Bethlehem know exactly where I am, and You are faithful. Let me rest in what You have said, even when I cannot yet see it. Come, Lord Jesus. Amen.`,
      shareLine: "God chose the smallest town in Judah — He knows exactly where you are.",
    },
  ],
  Christmas: [
    {
      title: "The Word Became Flesh",
      scriptureRef: "John 1:14",
      reflection: `There is no stranger sentence in all of history. The Word — the divine Logic that holds the galaxies in their courses, the creative Power that spoke light into darkness — became flesh. Became meat and bone and breath. Became a baby who needed to be fed.\n\nTheologians have a word for this: Incarnation. It means "into flesh." It is the hinge of all history, the event toward which every prophecy pointed and from which every redemption flows. And we celebrate it not in a cathedral of gold, but in the memory of a stable.\n\nWhat does it mean for your life today? This: God is not distant. He is not watching from a safe remove, insulated from your pain and your mess. He stepped directly into it. He wept at a tomb. He knew hunger and exhaustion and the ache of being misunderstood. He knows — in His body, not just His omniscience — what it is to be you.\n\nThe Incarnation is the loudest possible declaration that your humanity is not something God merely tolerates. He took it on. He wore it. He redeemed it from the inside. When you feel that your ordinary, embodied, struggling life is somehow beneath God's concern, remember Christmas. He came here. This is the kind of God we have.\n\nToday, wherever you are — in joy or in grief, in celebration or in loneliness — Emmanuel is with you. God with us. This is not a slogan. It is the fact that changes everything.`,
      prayer: `Lord Jesus, I stand amazed that You became what I am so that I could become what You are. Thank You for not staying far off. Thank You for the manger, for the flesh, for the tears, for the cross. Meet me today in the ordinary moments of my life — that is, after all, exactly where You chose to come. Amen.`,
      shareLine: "The God who made stars wore skin — He is not afraid of your ordinary life.",
    },
  ],
  Epiphany: [
    {
      title: "Following the Light You Have",
      scriptureRef: "Matthew 2:1-2",
      reflection: `The Magi did not have a Bible. They did not have a prophet to interpret their star or a synagogue to attend. They had starlight and a hunger to know what it meant. And they followed it — across deserts, through courts of a paranoid king, into the arms of a refugee family in a backwater town.\n\nEpiphany means "revealing." It is the season that asks: what is God revealing to you right now, and are you following it?\n\nMost of us are waiting for a burning bush before we move. We want certainty delivered in full before we commit. But the Magi had one star. That was all. And they followed it, step by step, until it stood over the place where the child lay.\n\nWhat is the small light in front of you? A prompting to call someone you've been avoiding? A book that keeps finding its way into your hands? A sense that a particular path is the right one, though you cannot see where it leads? The Magi's example suggests you don't need the full map — you need enough light for the next step.\n\nAnd here is what Epiphany promises: the light is leading somewhere real. It is leading to Christ. Every genuine impulse toward truth, toward beauty, toward the healing of the world, is a star pointing to the same Source. Follow the light you have. Take the step in front of you. He will be found.`,
      prayer: `Gracious God, give me the courage of the Magi — to follow the light even when I don't understand the full journey. Make me attentive to the ways You are revealing Yourself to me today. When I am tempted to wait for certainty, help me trust the light I have. Lead me to Jesus. Amen.`,
      shareLine: "You don't need the full map — just enough light for the next step.",
    },
  ],
  Lent: [
    {
      title: "The Dust We Are Made From",
      scriptureRef: "Psalm 51:1-3",
      reflection: `Ash Wednesday begins with a confrontation: "Remember that you are dust, and to dust you shall return." It is not meant to depress us. It is meant to free us.\n\nThere is a strange liberation in honesty. When David wrote Psalm 51, he had nowhere left to hide. The prophet had named his sin. The thin story he had been telling himself — that the affair with Bathsheba, the murder of Uriah — was anything other than what it was had completely collapsed. And out of that collapse came the most beautiful prayer of repentance ever written.\n\n"Have mercy on me, O God." Not "notice my good qualities." Not "weigh my sins against my virtues." Just: have mercy. David approached God with nothing in his hands and that turned out to be exactly the right posture.\n\nLent invites us to strip away the performances and the pretenses. Not because God is angry and needs to be appeased, but because we ourselves are tired of maintaining them. The honest prayer — "I have sinned, I need you, have mercy" — is not the prayer of defeat. It is the prayer that opens the door to genuine renewal.\n\nWhat needs to be named honestly before God this season? What fig leaf have you been holding in front of something you'd rather not look at? Set it down. You are dust, yes — but you are dust that God breathed into, dust that God became, dust that God is raising. That changes everything about what honesty costs and what it can produce.`,
      prayer: `Have mercy on me, O God. I come before You without a defense. You know what is there — the pride, the hiding, the half-repentances. I do not ask for justice; I ask for the mercy You have promised. Wash me. Create in me a clean heart. I am Yours, made from dust, but Yours. Amen.`,
      shareLine: "The prayer 'have mercy' is not defeat — it is the door to renewal.",
    },
    {
      title: "Hunger That Leads Home",
      scriptureRef: "Luke 15:17-20",
      reflection: `"He came to himself." Three words that contain the whole of repentance.\n\nThe prodigal son did not return home when things got hard. He returned when he finally stopped lying to himself about how hard things were. "He came to himself" — as if the real version of him had been submerged under layers of pride and fantasy, and finally broke the surface again.\n\nThe famine was not punishment. It was invitation. The hunger that brought the younger son to his knees was the very thing that brought him back to his father's house, to the best robe, to the ring and the fatted calf and the music and dancing. The lowest point became the turning point.\n\nLent is not a season of spiritual performance. It is a season of honest hunger. We fast and pray and give not to earn God's approval but to remember what we actually need. The disciplines of Lent are designed to create the same clarity that the famine gave the prodigal: I am not satisfied with what I have been living on. I need to go home.\n\nAnd the Father in Jesus's story does not wait at the door with folded arms. He runs. He runs. He sees His child "while he was still a great way off" and breaks into a run. That is the God you are returning to in this season of repentance — not a God of cold ledgers, but a Father who sprints toward His coming-home children.\n\nCome to yourself. Come home.`,
      prayer: `Father, I have wasted so much of what You gave me on things that left me empty. I come to myself today, and I come to You. I am not worthy — I know that. But You are running toward me, and I am running toward You. Receive me not as a servant, but as Your child. Amen.`,
      shareLine: "The Father doesn't wait at the door — He runs. That's the God you're coming home to.",
    },
  ],
  "Holy Week": [
    {
      title: "He Learned Obedience Through Suffering",
      scriptureRef: "Hebrews 5:7-9",
      reflection: `Holy Week is uncomfortable. It is supposed to be.\n\nWe walk with Jesus through days that the Gospel writers slow down to describe in careful detail — the anointing at Bethany, the last supper, the garden, the trials, the cross. The Church lingers here not to wallow in tragedy but because this is where everything happens. Here is where the love of God is most fully displayed.\n\nHebrews tells us that Jesus "offered up prayers and supplications with loud cries and tears." He who spoke the world into being wept in a garden, asking if there was any other way. The cup was not taken. He drank it.\n\nHe learned obedience through what He suffered. This phrase should stop us cold. The Son of God learned something — not because He was ignorant, but because obedience has a texture that only suffering can teach. He walked into this week not as a chess piece being moved into position, but as a Person choosing, step by step, the path of love.\n\nThis is what love looks like when it is tested: it stays. It does not flee the garden. It does not call down twelve legions of angels. It goes to the cross and says, "It is finished," and means it.\n\nSit with this today. Do not rush to Sunday. The wood of the cross is real. The weight of it was real. And it was carried — for you — with intention, with love, all the way to the end.`,
      prayer: `Lord Jesus, I do not want to look away from the cross this week. Help me stay present to what it cost You. Let the reality of Your suffering for me break through my familiarity and reach me somewhere deep. I am grateful in ways I do not have words for. All I have is my life — take it, and make it Yours. Amen.`,
      shareLine: "Love that is tested and stays — that is what the cross shows us.",
    },
  ],
  Easter: [
    {
      title: "Death Could Not Hold Him",
      scriptureRef: "Romans 6:9-11",
      reflection: `Christ being raised from the dead will never die again. Death no longer has dominion over Him.\n\nThis is the fact that holds the Christian life together. Not merely that something beautiful happened on a Sunday morning two thousand years ago — though it did — but that the event's implications are still unfolding. Death has been defeated. Not wound down, not negotiated with, not put on pause. Defeated. The resurrection of Jesus was God's decisive judgment against death itself.\n\nAnd here is the astonishing thing Paul wants us to understand: you are inside that event. "Consider yourselves dead to sin and alive to God in Christ Jesus." You are not watching the resurrection from the outside, the way you might watch a documentary about a historical battle. You are in it. You are planted into it. When Christ died, something in you died. When He rose, something in you rose.\n\nThis means that the patterns of death that have governed your life — the shame, the addiction, the grudge, the fear — do not have the final word. They are operating under a jurisdiction that has already been overthrown. You have standing to tell them so.\n\nEaster is not one day. It is a posture. It is the deep orientation of a person who knows that the last word has been spoken, that the story ends in resurrection, that the grave could not hold the Author of life — and that the same power lives in them.\n\nLive like it today. Death has no dominion.`,
      prayer: `Risen Lord, let the reality of Your resurrection reshape how I move through this day. When I am tempted toward despair, remind me: death has no dominion. When old patterns pull at me, remind me: I am alive to God. I want to live from the resurrection, not just believe it. Make it real in me today. Amen.`,
      shareLine: "You are not watching the resurrection — you are inside it.",
    },
  ],
  Summer: [
    {
      title: "Faithful in Small Things",
      scriptureRef: "Luke 16:10",
      reflection: `The heroic moments are few. The ordinary moments are many. This is not a failure of our lives; it is their texture.\n\nJesus's teaching on faithfulness is relentlessly practical: "Whoever is faithful in a very little is faithful also in much." The implication is that most of us will spend most of our lives in the "very little." The remarkable, the pivotal, the high-stakes — these are the exception. The cup of water, the returned call, the kept promise, the quiet prayer — these are the life.\n\nThere is a particular temptation in ordinary time (and summer can feel very ordinary): to half-commit. To be present in body but absent in spirit. To phone in the relationships, the work, the worship, because the stakes don't feel high enough to warrant full attention. We save our best selves for important occasions and discover that there are fewer important occasions than we thought.\n\nBut Jesus says faithfulness in small things is not preparation for faithfulness in large things — it is faithfulness, full stop. The person who is reliable in ordinary time is the person of genuine character. The devotion practiced in the quiet season is the devotion that holds when the storms come.\n\nWhat small thing is in front of you today? A conversation you have been putting off? A commitment you've been only half-keeping? Give it your whole self. The faithfulness that matters most is usually not the kind anyone sees.`,
      prayer: `Lord, I confess that I often save my best for the big moments and sleepwalk through the small ones. Teach me faithfulness in the ordinary. Help me bring my whole self to the unremarkable moments — because they are, in fact, the ones that make me who I am. Let me be faithful today, in little things. Amen.`,
      shareLine: "Faithfulness in small things is not training for the real thing — it is the real thing.",
    },
    {
      title: "Be Still and Know",
      scriptureRef: "Psalm 46:10",
      reflection: `The command is strange. Be still. In the middle of a psalm about nations crashing and mountains falling into the sea and the earth melting, God says: be still.\n\nNot "be still when things calm down." Not "be still once you've solved the problem." Be still now — in the chaos, in the noise, in the unresolved situation — and know that I am God.\n\nStillness is a spiritual discipline that summer can unexpectedly offer if we let it. The pace changes (or at least it can). There is more light, more space, more opportunity to sit outside and simply be. Many of us race through these weeks filling every gap with activity, afraid of what stillness might ask us to hear.\n\nWhat is God wanting to say to you that the noise has been covering? There is something under the busyness — a grief not fully felt, a joy not fully received, a question not fully asked. The command to "be still and know" is not a demand for more productive quiet time. It is an invitation to stop performing your life long enough to actually live it.\n\nBe still today. Even for ten minutes. Put down the phone, step outside, and let the first few minutes of silence be uncomfortable. Push past it. Something is waiting for you there — not a list, not an answer, but a Presence. The One who makes wars cease and breaks the bow. He is in this, too.`,
      prayer: `God, I am not very good at stillness. But I want to be. Quiet the noise inside me today — the anxiety, the agenda, the constant review of what I should be doing. Let me simply know that You are God. That is enough for today. I am still. I am here. Amen.`,
      shareLine: "The command is 'be still' — not 'be still once things calm down.'",
    },
  ],
  Harvest: [
    {
      title: "Gratitude as a Way of Seeing",
      scriptureRef: "1 Thessalonians 5:18",
      reflection: `Give thanks in all circumstances. Not for all circumstances — Paul is too honest for that. He does not ask us to pretend that illness is good or loss is good or injustice is good. He asks us to give thanks in all circumstances, which is a different and harder and more hopeful thing.\n\nGratitude as a spiritual practice is not the same as forced positivity. It is a discipline of attention — a decision to look for the evidence of God's goodness even when that evidence is surrounded by much that is painful or confusing.\n\nThe autumn harvest has long been a natural teacher of this. The same ground that looked dead all winter produces grain. The same trees that seemed bare now blazon with color before they let go. There is something in the dying season that is extravagantly beautiful — if you are paying attention.\n\nWhat has this year given you that you have not yet named before God? Not only the obvious gifts — health, relationships, provision — but the smaller ones. The conversation that arrived at exactly the right time. The ordinary meal that suddenly tasted like abundance. The moment in traffic when a song came on that you needed to hear.\n\nGratitude does not change our circumstances. It changes us — the angle from which we see, the texture of what we receive, the resilience with which we move through difficulty. A grateful person is not a naive person; they are a person who has trained their eyes to see truly.\n\nGive thanks today. Not because everything is fine. Because God is faithful, and the evidence is everywhere.`,
      prayer: `Father, I want to be a grateful person — not performatively, but truly. Open my eyes today to the evidence of Your goodness that I have been walking past. I name before You what You have given me. And in the places where I cannot yet see the gift, give me faith that You are still at work. Thank You. Amen.`,
      shareLine: "Gratitude doesn't change your circumstances — it changes how clearly you see them.",
    },
  ],
};

const FALLBACK: SeasonEntry = {
  title: "In His Presence",
  scriptureRef: "Psalm 16:11",
  reflection: `You make known to me the path of life; in Your presence there is fullness of joy; at Your right hand are pleasures forevermore.\n\nThe Psalmist has discovered something that our restless culture keeps forgetting: joy is not a destination reached by getting the right things in place. Joy is a Presence. It is found in proximity to God — in prayer, in silence, in the gathered people of God, in the Word.\n\nThis does not mean that life in God's presence is free of hardship. The Psalms are too honest for that. But there is a fullness — a wholeness, a "enough-ness" — that is available in communion with God that is simply not available anywhere else. The Psalmist is not speaking as a person for whom everything worked out. He is speaking as a person who, through difficulty and celebration alike, found that the nearness of God was sufficient.\n\nPractice nearness today. It does not require a retreat or a dramatic spiritual experience. It requires a moment of honest attention — a turning toward the One who is already turned toward you. Breathe. Be here. Let the presence of God be what it is: the path of life, the source of joy, the ground of your peace.\n\nThe pleasures of His right hand are not reserved for another time. They are available now, in this ordinary moment, to anyone willing to be present.`,
  prayer: `Lord, I want to live in Your presence — not just visit it. Let this day be marked by an awareness of You that runs underneath everything I do. When I drift into distraction, call me back. You are the path of life, and I want to walk it. Here I am. Amen.`,
  shareLine: "Joy is not a destination — it is a Presence. Be near to God today.",
};

export function pickSeasonContent(season: string): SeasonEntry {
  const options = SEASONAL_CONTENT[season];
  if (!options || options.length === 0) return FALLBACK;
  const idx = Math.floor(Math.random() * options.length);
  return options[idx] ?? FALLBACK;
}

// ── Fake adapter (dev / no API key) ──────────────────────────────────────────

export class FakeLlmAdapter implements LlmAdapter {
  async translate(req: TranslationRequest): Promise<string> {
    console.log(`[FAKE LLM] Translating ${req.section} from ${req.sourceLang} → ${req.targetLang}`);
    return `[${req.targetLang.toUpperCase()} DRAFT] ${req.sourceText}`;
  }

  async generate(req: GenerateRequest): Promise<GeneratedDevotion> {
    console.log(`[FAKE LLM] Generating for season=${req.season} date=${req.date}`);
    await new Promise((r) => setTimeout(r, 600)); // simulate latency
    const content = pickSeasonContent(req.season);
    return {
      ...content,
      // Fake scripture text — real adapter would fetch from Bible API or generate
      scriptureText: `[${req.translationCode}] ${content.scriptureRef} — Scripture text auto-fetched on save.`,
    };
  }
}

// ── Anthropic adapter (production) ───────────────────────────────────────────

export class AnthropicLlmAdapter implements LlmAdapter {
  private readonly apiKey: string;
  private readonly model: string;

  constructor(apiKey: string, model = "claude-haiku-5-5") {
    this.apiKey = apiKey;
    this.model = model;
  }

  async translate(req: TranslationRequest): Promise<string> {
    const result = await this.callClaude(
      `Translate the following ${req.section.replace("_", " ")} from ${req.sourceLang} to ${req.targetLang}. Return only the translated text, no explanation.\n\n${req.sourceText}`,
    );
    return result.trim();
  }

  async generate(req: GenerateRequest): Promise<GeneratedDevotion> {
    const prompt = `You are a gifted devotional writer for a Christian daily devotional app.

Today is ${req.date} (${req.dayOfWeek}). The liturgical/seasonal context is: ${req.seasonDetail}.

Write a complete daily devotional appropriate for this season. Return ONLY valid JSON with these exact keys:
- "title": 5–8 word title that is specific, compelling, and thematically tied to the season
- "scriptureRef": a Bible reference appropriate for ${req.season} (e.g. "Romans 8:1-4")
- "scriptureText": the exact verse text in ${req.translationCode} translation
- "reflection": 350–450 words — open with the scripture's context, develop a theme relevant to ${req.season} and modern daily life, close with a personal challenge or call to action. Use paragraph breaks.
- "prayer": 80–120 words — a conversational first-person prayer responding to the reflection, specific and heartfelt, ending with Amen
- "shareLine": one punchy sentence under 120 characters for social media (no hashtags, no emoji)

Respond with ONLY the JSON object, no markdown, no code fences, no explanation.`;

    const raw = await this.callClaude(prompt);

    // Strip any accidental markdown code fences
    const cleaned = raw.replace(/^```[a-z]*\n?/i, "").replace(/\n?```$/, "").trim();

    try {
      return JSON.parse(cleaned) as GeneratedDevotion;
    } catch {
      throw new Error("LLM returned invalid JSON for devotional generation");
    }
  }

  private async callClaude(userContent: string): Promise<string> {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 2048,
        messages: [{ role: "user", content: userContent }],
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Anthropic API error ${res.status}: ${err}`);
    }

    const data = await res.json() as {
      content: Array<{ type: string; text: string }>;
    };
    const text = data.content.find((c) => c.type === "text")?.text ?? "";
    if (!text) throw new Error("Anthropic returned empty content");
    return text;
  }
}

// ── Factory ───────────────────────────────────────────────────────────────────

export function createLlmAdapter(): LlmAdapter {
  const apiKey = process.env["ANTHROPIC_API_KEY"];
  if (apiKey) {
    const model = process.env["ANTHROPIC_MODEL"] ?? "claude-haiku-5-5";
    console.log(`[LLM] Using Anthropic adapter (model: ${model})`);
    return new AnthropicLlmAdapter(apiKey, model);
  }
  console.log("[LLM] No ANTHROPIC_API_KEY — using fake adapter");
  return new FakeLlmAdapter();
}
