/* =====================================================================
   ملف الإعدادات — عدّل هنا فقط
   Settings file — edit only this file to personalise the museum
   ===================================================================== */

window.MUSEUM_CONFIG = {
  /* اللغة الافتراضية عند الفتح: "ar" أو "en" */
  defaultLang: "ar",

  /* الأسماء — يمكن تغيير اسم المُرسَل إليه من الرابط: index.html?to=Sara */
  names: {
    from: { ar: "محمد", en: "Mohammed" },
    to:   { ar: "سارة", en: "Sara" }
  },

  /* ألوان الشخصيات */
  characters: {
    boy:  { skin: "#e0ac83", hair: "#2b1d14", shirt: "#f3efe6", vest: "#5a4636", pants: "#c8b48a", shoes: "#3a2a20" },
    girl: { skin: "#e8b896", hair: "#1e1410", top: "#1c1c1c", pants: "#5d6b3d", shoes: "#2a2a2a" }
  },

  /* الصور — ضع صورك بجانب index.html وعدّل المسارات والعناوين
     أي عدد من الصور يعمل، والمتحف يطول تلقائياً */
  photos: [
    { src: "photo1.jpg", caption: { ar: "أول لقاء 💕",        en: "The day we met 💕" } },
    { src: "photo2.jpg", caption: { ar: "رحلتنا الأولى ✈️",   en: "Our first trip ✈️" } },
    { src: "photo3.jpg", caption: { ar: "ضحكتك المفضلة 😄",   en: "Your best laugh 😄" } },
    { src: "photo4.jpg", caption: { ar: "يوم لا يُنسى 🌙",    en: "Unforgettable day 🌙" } },
    { src: "photo5.jpg", caption: { ar: "نحن ❤️",             en: "Us ❤️" } },
    { src: "photo6.jpg", caption: { ar: "والقادم أجمل ✨",    en: "The best is yet to come ✨" } }
  ],

  /* موسيقى اختيارية: ضع ملف mp3 واكتب مساره، أو اتركه فارغاً "" */
  music: "",

  /* نصوص الواجهة */
  texts: {
    ar: {
      introSmall: "إلى {to}",
      introTitle: "متحف ذكرياتنا",
      introSub: "تجوّلي بين ذكرياتنا… وفي النهاية سؤال ينتظرك 🙈",
      start: "ادخلي المتحف",
      hintDesktop: "تحرّك بالأسهم أو W A S D",
      hintMobile: "حرّك بالعصا في الأسفل",
      goal: "امشِ حتى نهاية القاعة 💌",
      screenTitle: "سؤال مهم…",
      question: "هل تقبلين الزواج مني؟",
      yes: "نعم",
      no: "لا",
      subtitles: [
        "فكّري جيداً قبل الإجابة 🥺",
        "متأكدة؟ 🤨",
        "طيب جربي مرة ثانية…",
        "الزر يكبر، لاحظتِ؟ 😏",
        "خلاص صرتِ تقصدينها 😒",
        "ما في مهرب 😌",
        "اضغطي نعم وخلّصينا 😂"
      ],
      successTitle: "قالت نعم! 💍",
      successSub: "أحبك يا {to} ❤️ — {from}",
      replay: "شاهدي المتحف مرة أخرى",
      fileWarnTitle: "افتح المشروع عبر سيرفر",
      fileWarnSub: "المتصفح يمنع تحميل الصور ثلاثية الأبعاد من ملف محلي. ارفع المجلد على استضافة (Netlify / GitHub Pages) أو شغّله عبر Live Server.",
      loading: "جارِ التحميل…",
      webglError: "جهازك لا يدعم العرض ثلاثي الأبعاد (WebGL)."
    },
    en: {
      introSmall: "For {to}",
      introTitle: "Our Museum",
      introSub: "Walk through our memories… there's a question at the end 🙈",
      start: "Enter the museum",
      hintDesktop: "Move with arrow keys or W A S D",
      hintMobile: "Use the joystick below",
      goal: "Walk to the end of the hall 💌",
      screenTitle: "An important question…",
      question: "Will you marry me?",
      yes: "Yes",
      no: "No",
      subtitles: [
        "Think carefully before answering 🥺",
        "Are you sure? 🤨",
        "Okay, try again…",
        "The yes is getting bigger 😏",
        "Okay now you're doing it on purpose 😒",
        "There's no escape 😌",
        "Just press yes already 😂"
      ],
      successTitle: "She said YES! 💍",
      successSub: "I love you, {to} ❤️ — {from}",
      replay: "Walk the museum again",
      fileWarnTitle: "Open the project through a server",
      fileWarnSub: "Browsers block 3D image loading from a local file. Upload the folder to a host (Netlify / GitHub Pages) or run it with a local server (e.g. VS Code Live Server).",
      loading: "Loading…",
      webglError: "Your device does not support 3D rendering (WebGL)."
    }
  }
};
