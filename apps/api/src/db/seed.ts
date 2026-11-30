/**
 * Seed script: KJV/WEB verses (sample) + sample devotionals + staff fixtures + reader fixture.
 * PRD §22 sample content.
 */
import "dotenv/config";
import { db } from "./index.js";
import { staffUsers, translations, voices, devotionals, versions } from "./schema.js";

async function seed() {
  console.log("Seeding database…");

  // ── Translations ──────────────────────────────────────────────────────────
  await db.insert(translations).values([
    { code: "KJV", lang: "en", name: "King James Version", licenceStatus: "public_domain", attributionText: "King James Version (1769)" },
    { code: "WEB", lang: "en", name: "World English Bible", licenceStatus: "public_domain", attributionText: "World English Bible" },
  ]).onConflictDoNothing();

  // ── Voices (fake) ─────────────────────────────────────────────────────────
  await db.insert(voices).values([
    { provider: "fake", providerVoiceId: "fake-en-1", lang: "en", name: "Grace (English)", styleLabel: "Warm" },
    { provider: "fake", providerVoiceId: "fake-yo-1", lang: "yo", name: "Taiwo (Yorùbá)", styleLabel: "Natural" },
    { provider: "fake", providerVoiceId: "fake-ha-1", lang: "ha", name: "Aminu (Hausa)", styleLabel: "Clear" },
    { provider: "fake", providerVoiceId: "fake-sw-1", lang: "sw", name: "Amani (Kiswahili)", styleLabel: "Warm" },
  ]).onConflictDoNothing();

  // ── Staff fixtures ────────────────────────────────────────────────────────
  const staffFixtures = [
    { email: "tunde@dailyword.app", name: "Tunde Bakare", role: "admin" as const, reviewLangs: ["yo"], status: "active" as const },
    { email: "adaeze@dailyword.app", name: "Adaeze Okafor", role: "editor" as const, reviewLangs: [], status: "active" as const },
    { email: "kwame@dailyword.app", name: "Kwame Mensah", role: "writer" as const, reviewLangs: [], status: "active" as const },
    { email: "wanjiru@dailyword.app", name: "Wanjiru Kamau", role: "writer" as const, reviewLangs: ["sw"], status: "active" as const },
    { email: "thandiwe@dailyword.app", name: "Thandiwe Nkosi", role: "writer" as const, reviewLangs: [], status: "invited" as const },
    { email: "kofi@dailyword.app", name: "Kofi Asante", role: "editor" as const, reviewLangs: [], status: "deactivated" as const },
  ];

  const insertedStaff = await db.insert(staffUsers).values(staffFixtures).onConflictDoNothing().returning();
  const writerIdByEmail = Object.fromEntries(insertedStaff.map((s) => [s.email, s.id]));

  // ── Sample devotionals (PRD §22) ──────────────────────────────────────────
  const writerId = writerIdByEmail["kwame@dailyword.app"] ?? null;

  const sampleDevotionals = [
    {
      date: "2026-12-07",
      title: "New Every Morning",
      scriptureRef: "Lamentations 3:22-23",
      scriptureText: "It is of the LORD's mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.",
      reflection: `Every morning carries with it a promise — not just of a new day, but of new mercies from God Himself. Lamentations was written in a season of profound loss, yet out of that grief came one of the most enduring declarations of hope in all of Scripture.\n\nThe word "new" here is not decorative. It is a statement of God's character. His mercies are not recycled leftovers from yesterday's grace — they are fresh, abundant, tailored for whatever today holds. What felt impossible yesterday is met with new supply this morning.\n\nThis is the rhythm of walking with God: returning each day to One whose faithfulness does not waver with our circumstances. His great faithfulness is not earned by our consistency; it is rooted in His nature.`,
      prayer: "Lord, I receive today's mercies with open hands. Where yesterday left marks of failure or grief, let your freshness meet me now. Teach me to begin each morning in gratitude, knowing that your faithfulness is the most stable thing in my life. Amen.",
      shareLine: "They are new every morning: great is thy faithfulness.",
    },
    {
      date: "2026-12-08",
      title: "When the Brook Dries Up",
      scriptureRef: "1 Kings 17:7-9",
      scriptureText: "And it came to pass after a while, that the brook dried up, because there had been no rain in the land. And the word of the LORD came unto him, saying, Arise, get thee to Zarephath, which belongeth to Zidon, and dwell there: behold, I have commanded a widow woman there to sustain thee.",
      reflection: "The brook was God's provision. And then it dried up. Elijah didn't sin to cause it. He had obeyed. Yet the supply stopped.\n\nThere are seasons where what used to work stops working — not because we have done something wrong, but because God is directing us elsewhere. The drying of the brook was not an end; it was a redirect.\n\nGod's next word to Elijah didn't come until the brook was completely dry. Sometimes provision must be visibly exhausted before we are ready to receive direction. The discomfort of an empty brook makes us willing to move.\n\nThe new assignment was strange: a widow in Zarephath would sustain him. Not a king. Not a wealthy patron. A widow. God rarely resupplies through the channels we would choose.",
      prayer: "God, when the familiar sources dry up, steady my heart. Let me not mistake the closed channel for your absence. Give me ears to hear the next word of direction, and courage to trust the unexpected vessels you choose. Amen.",
      shareLine: "God's provision rarely comes through the channels we would choose.",
    },
    {
      date: "2026-12-09",
      title: "The Lord Is My Shepherd: Finding Rest, Provision and Courage When the Road Runs Through the Valley",
      scriptureRef: "Psalm 23:1-6",
      scriptureText: "The LORD is my shepherd; I shall not want. He maketh me to lie down in green pastures: he leadeth me beside the still waters. He restoreth my soul: he leadeth me in the paths of righteousness for his name's sake. Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me. Thou preparest a table before me in the presence of mine enemies: thine ointment doth anoint my head; my cup runneth over. Surely goodness and mercy shall follow me all the days of my life: and I will dwell in the house of the LORD for ever.",
      reflection: `The shepherd of Psalm 23 is not a distant figure. He leads, restores, and walks alongside. Every phrase in this ancient poem is an answer to a human fear: want, fatigue, danger, enemies, the future.\n\nNotice what the shepherd does not promise: an easy path. The valley is real. The enemies are present at the table. What changes is not the difficulty, but the company. "Thou art with me" is the pivot of the whole psalm.\n\nTo live in the house of the LORD forever is not primarily about geography — it is about relationship. The psalm ends where it begins: in the presence of the Good Shepherd.`,
      prayer: "Good Shepherd, you know every part of the road ahead of me. Lead me through the valley without my fear, and let your presence be more real than the shadows. I trust your rod and your staff. Amen.",
      shareLine: "Thou art with me.",
    },
    {
      date: "2026-12-10",
      title: "Jesus Wept",
      scriptureRef: "John 11:35",
      scriptureText: "Jesus wept.",
      reflection: "The shortest verse in the Bible carries enormous weight. At the tomb of Lazarus, knowing full well he was about to raise him from the dead, Jesus still wept. He did not rush past the grief of Mary and Martha. He entered it.\n\nThis is not weakness. It is the character of a God who does not stand outside human suffering and issue instructions from a distance. He stands beside us in our tears before he shows us the miracle.\n\nIf you are grieving today, know that you are not alone. God is not impatient with your sorrow. He wept too.",
      prayer: "Lord, thank you that you are not unmoved by my pain. Let your presence comfort me in the places where words do not reach. Amen.",
      shareLine: "Jesus wept.",
    },
    {
      date: "2026-12-11",
      title: "Be Still",
      scriptureRef: "Psalm 46:10",
      scriptureText: "Be still, and know that I am God: I will be exalted among the heathen, I will be exalted in the earth.",
      reflection: `In a world that rewards activity and speed, stillness feels like a loss of ground. But the command to be still is not an invitation to passivity — it is an invitation to trust.\n\nTo "know" here means to experience, to recognise. When we are still, we position ourselves to perceive what is already true: that God is God. The noise does not change the reality; it only obscures it.\n\nSet aside a few minutes today to be deliberately quiet. No list. No plan. Just presence.`,
      prayer: "Lord, slow me down. Quiet the noise inside and around me. Let me know you again in the stillness. You are exalted above every urgency that crowds my heart today. Amen.",
      shareLine: "Be still, and know that I am God.",
    },
  ];

  for (const d of sampleDevotionals) {
    const [inserted] = await db
      .insert(devotionals)
      .values({
        date: d.date,
        status: "scheduled",
        writerId,
        scheduledAt: new Date(`${d.date}T00:00:00Z`),
      })
      .onConflictDoNothing()
      .returning();

    if (inserted) {
      await db.insert(versions).values({
        devotionalId: inserted.id,
        lang: "en",
        title: d.title,
        scriptureRef: d.scriptureRef,
        translationCode: "KJV",
        scriptureText: d.scriptureText,
        scriptureMode: "bible",
        reflection: d.reflection,
        reflectionMode: "source",
        prayer: d.prayer,
        prayerMode: "source",
        shareLine: d.shareLine,
        textStatus: "approved",
      }).onConflictDoNothing();
    }
  }

  console.log("✓ Database seeded successfully.");
  console.log("  Staff: Tunde (Admin+yo), Adaeze (Editor), Kwame (Writer), Wanjiru (Writer+sw), Thandiwe (invited), Kofi (deactivated)");
  console.log(`  Devotionals: ${sampleDevotionals.length} sample entries scheduled for Dec 2026`);
  console.log("  OTP in dev mode: always 123456");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
