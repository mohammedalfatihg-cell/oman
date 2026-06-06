// ============================================
// EXTRA TIME — قاعدة الأسئلة
// عدّل هنا قبل كل حلقة
// ============================================

const SHOW_CONFIG = {
  title_ar: "الوقت الإضافي",
  title_en: "EXTRA TIME",
  sponsor: "Omantel | عمانتل",

  players: [
    {
      id: "left",
      name_ar: "زياد الحسان",
      name_en: "Ziyad Al-Hassan",
      photo: "assets/player1.jpg", // ضع صورة الضيف هنا
      color: "#FF6B35",            // لون اللاعب الأول
      colorGlow: "rgba(255,107,53,0.4)"
    },
    {
      id: "right",
      name_ar: "محمد الفاتح",
      name_en: "Mohamed Al-Fateh",
      photo: "assets/player2.jpg", // ضع صورة الضيف هنا
      color: "#00D4FF",            // لون اللاعب الثاني
      colorGlow: "rgba(0,212,255,0.4)"
    }
  ],

  question_time: 15, // ثانية لكل سؤال
  bonus_time: 3,     // ثوان للـ Bonus Point
  points_normal: 1,
  points_bonus: 2,   // نقاط السؤال الأخير
};

const QUESTIONS = [
  {
    id: 1,
    question_ar: "كم مرة فاز المنتخب البرازيلي بكأس العالم؟",
    question_en: "How many times has Brazil won the FIFA World Cup?",
    answer_ar: "٥ مرات",
    answer_en: "5 Times",
    category: "⚽ كرة القدم",
    is_final: false
  },
  {
    id: 2,
    question_ar: "ما هو أسرع رياضي في العالم؟",
    question_en: "Who is considered the fastest man in the world?",
    answer_ar: "أوساين بولت",
    answer_en: "Usain Bolt",
    category: "🏃 ألعاب القوى",
    is_final: false
  },
  {
    id: 3,
    question_ar: "في أي مدينة أُقيمت أولمبياد 2024؟",
    question_en: "Which city hosted the 2024 Olympics?",
    answer_ar: "باريس",
    answer_en: "Paris",
    category: "🏅 الأولمبياد",
    is_final: false
  },
  {
    id: 4,
    question_ar: "كم عدد لاعبي كرة القدم في الملعب لكل فريق؟",
    question_en: "How many players per team on a football field?",
    answer_ar: "١١ لاعب",
    answer_en: "11 Players",
    category: "⚽ كرة القدم",
    is_final: false
  },
  {
    id: 5,
    question_ar: "ما هي الرياضة التي يُعرف بها الـ Grand Slam؟",
    question_en: "Which sport is the Grand Slam associated with?",
    answer_ar: "التنس",
    answer_en: "Tennis",
    category: "🎾 التنس",
    is_final: false
  },
  {
    id: 6,
    question_ar: "من هو هداف كأس العالم 2022 في قطر؟",
    question_en: "Who was the top scorer at the 2022 World Cup in Qatar?",
    answer_ar: "كيليان مبابي",
    answer_en: "Kylian Mbappé",
    category: "⚽ كرة القدم",
    is_final: false
  },
  {
    id: 7,
    question_ar: "كم دقيقة تستمر مباراة كرة السلة في NBA؟",
    question_en: "How many minutes is an NBA basketball game?",
    answer_ar: "٤٨ دقيقة",
    answer_en: "48 Minutes",
    category: "🏀 كرة السلة",
    is_final: false
  },
  {
    id: 8,
    question_ar: "ما هو الاسم الحقيقي لـ Rocky Balboa؟",
    question_en: "What is Rocky Balboa's real actor name?",
    answer_ar: "سيلفستر ستالون",
    answer_en: "Sylvester Stallone",
    category: "🎬 رياضة وسينما",
    is_final: false
  },
  {
    id: 9,
    question_ar: "ما هي أطول مباراة تنس في التاريخ بالساعات؟",
    question_en: "What is the longest tennis match in history (hours)?",
    answer_ar: "١١ ساعة و٥ دقائق",
    answer_en: "11 Hours & 5 Minutes",
    category: "🎾 التنس",
    is_final: false
  },
  {
    id: 10,
    question_ar: "🔥 السؤال الأخير — ما هو الرقم القياسي العالمي لأعلى تسجيل في مباراة NBA واحدة؟",
    question_en: "🔥 FINAL — What is the NBA single-game scoring record?",
    answer_ar: "١٠٠ نقطة — وِلت تشامبرلن",
    answer_en: "100 Points — Wilt Chamberlain",
    category: "🏀 THE FINAL SHOT",
    is_final: true
  }
];
