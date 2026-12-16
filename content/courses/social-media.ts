import type { CourseDef } from "../types";

// Social Media Management for Beginners.
// Modules 1 and 3 are complete. Modules 2, 4, 5 and 6 have one sample lesson each.
// Exercises s1, s2, s3 are marked by the n8n workflow. Their question text must
// match the rubric inside n8n. If you change a question here, change n8n too.

export const socialMediaCourse: CourseDef = {
  slug: "social-media-management",
  name: {
    en: "Social Media Management for Beginners",
    ur: "Beginners ke liye Social Media Management",
  },
  description: {
    en: "Plan, create and track social media content for a small Pakistani business, step by step.",
    ur: "Ek chhote Pakistani business ke liye social media content plan karna, banana aur track karna, qadam ba qadam.",
  },
  skillCategory: "Digital Marketing",
  difficulty: "beginner",
  status: "published",
  icon: "megaphone",
  modules: [
    // ------------------------------------------------------------------ Module 1
    {
      slug: "intro-smm",
      title: { en: "Introduction to Social Media Management", ur: "Social Media Management ka Taaruf" },
      description: {
        en: "What a social media manager does, how to set goals, and who you are talking to.",
        ur: "Social media manager kya karta hai, goals kaise set karte hain, aur aap kis se baat kar rahe hain.",
      },
      contentLevel: "full",
      lessons: [
        {
          slug: "what-smm-does",
          title: { en: "What a social media manager does", ur: "Social media manager kya karta hai" },
          minutes: 5,
          objectives: [
            { en: "Name the main tasks of a social media manager", ur: "Social media manager ke main kaam bata saken" },
            { en: "Tell the difference between posting and managing", ur: "Sirf post karne aur manage karne ka farq samajh saken" },
            { en: "Connect social media work to business results", ur: "Social media ke kaam ko business results se jor saken" },
          ],
          explanation: [
            {
              en: "A social media manager runs a brand's social accounts with a plan. The job is not only posting pictures. It is deciding what to post, when, for whom, and then checking if it worked.",
              ur: "Social media manager ek brand ke social accounts ko plan ke saath chalata hai. Kaam sirf tasveerein post karna nahi. Yeh decide karna hai ke kya post karna hai, kab, kis ke liye, aur phir check karna ke kaam bana ya nahi.",
            },
            {
              en: "The work has five parts: planning, creating content, publishing, engaging with people (comments and DMs), and measuring results.",
              ur: "Is kaam ke paanch hissay hain: planning, content banana, publish karna, logon se engage karna (comments aur DMs), aur results measure karna.",
            },
            {
              en: "Every post should help a business goal, such as more WhatsApp orders, more shop visits, or more people knowing the brand.",
              ur: "Har post kisi business goal ki madad kare, jaise zyada WhatsApp orders, dukaan par zyada log, ya zyada log brand ko janein.",
            },
          ],
          example: {
            title: { en: "A home bakery in Lahore", ur: "Lahore ki ek home bakery" },
            body: {
              en: "Sana runs a home bakery in Johar Town. Before, she posted cake photos whenever she had time. Her new social media manager made a weekly plan, answered DMs within an hour, added an 'Order on WhatsApp' button, and checked which posts brought orders. Orders from Instagram became easy to track.",
              ur: "Sana Johar Town mein home bakery chalati hai. Pehle woh jab waqt milta cake ki photos post kar deti thi. Naye social media manager ne weekly plan banaya, DMs ka jawab ek ghante mein diya, 'WhatsApp par order karein' button lagaya, aur dekha ke kaun si posts se orders aaye. Instagram se aane wale orders track karna aasaan ho gaya.",
            },
          },
          takeaways: [
            { en: "Managing means planning, creating, publishing, engaging and measuring.", ur: "Manage karne ka matlab hai planning, banana, publish, engage aur measure karna." },
            { en: "Every post should support a business goal.", ur: "Har post ko kisi business goal ki madad karni chahiye." },
            { en: "Replying to people is part of the job, not extra work.", ur: "Logon ko jawab dena kaam ka hissa hai, extra kaam nahi." },
          ],
          exercises: [
            {
              slug: "smm-1-1-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: {
                en: "Which task is part of social media MANAGEMENT, not just posting?",
                ur: "Kaun sa kaam social media MANAGEMENT ka hissa hai, sirf posting ka nahi?",
              },
              options: [
                { id: "a", text: { en: "Uploading a photo", ur: "Ek photo upload karna" } },
                { id: "b", text: { en: "Checking which posts brought WhatsApp orders", ur: "Check karna ke kaun si posts se WhatsApp orders aaye" } },
                { id: "c", text: { en: "Changing the profile picture", ur: "Profile picture badalna" } },
                { id: "d", text: { en: "Following random accounts", ur: "Random accounts ko follow karna" } },
              ],
              correctAnswer: "b",
              explanation: {
                en: "Measuring results and linking them to sales is what turns posting into management.",
                ur: "Results measure karna aur unhein sales se jorna hi posting ko management banata hai.",
              },
            },
            {
              slug: "smm-1-1-q2",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: {
                en: "Replying to comments and DMs is part of a social media manager's job.",
                ur: "Comments aur DMs ka jawab dena social media manager ke kaam ka hissa hai.",
              },
              options: [
                { id: "true", text: { en: "True", ur: "Sahi" } },
                { id: "false", text: { en: "False", ur: "Ghalat" } },
              ],
              correctAnswer: "true",
              explanation: {
                en: "Engagement is one of the five parts of the job. Slow replies lose customers.",
                ur: "Engagement kaam ke paanch hisson mein se ek hai. Der se jawab dene se customer chale jate hain.",
              },
            },
            {
              slug: "smm-1-1-q3",
              type: "short",
              checkType: "rubric",
              difficulty: 2,
              question: {
                en: "In one or two sentences, name the five parts of social media management.",
                ur: "Ek ya do jumlon mein social media management ke paanch hissay batayein.",
              },
              placeholder: { en: "Planning, ...", ur: "Planning, ..." },
              correctAnswer: "planning, creating, publishing, engaging, measuring",
              criteria: {
                minWords: 3,
                points: [
                  { any: ["plan", "decide what", "decide when", "decide which", "kya post", "kab post", "strateg"], label: { en: "planning", ur: "planning" }, fix: { en: "Add planning: deciding what and when to post.", ur: "Planning shamil karein: kya aur kab post karna hai." } },
                  { any: ["creat", "content bana", "design", "make the post", "make posts", "making post", "post bana", "write the post"], label: { en: "creating content", ur: "content banana" }, fix: { en: "Add creating content.", ur: "Content banana shamil karein." } },
                  { any: ["publish", "post", "schedul", "online", "upload", "share"], label: { en: "publishing", ur: "publish karna" }, fix: { en: "Add publishing or scheduling posts.", ur: "Publish ya schedule karna shamil karein." } },
                  { any: ["engag", "repl", "comment", "dm", "jawab", "talk with", "talk to", "baat"], label: { en: "engaging with people", ur: "logon se engage karna" }, fix: { en: "Add engaging: replying to comments and DMs.", ur: "Engage karna shamil karein: comments aur DMs ka jawab." } },
                  { any: ["measur", "analy", "track", "result", "insight", "check how", "nateej"], label: { en: "measuring results", ur: "results measure karna" }, fix: { en: "Add measuring results with analytics.", ur: "Analytics se results measure karna shamil karein." } },
                ],
                followUp: { en: "Can you list each part as a separate word, for example 'planning, ...'?", ur: "Kya aap har hissa alag lafz mein likh sakte hain, jaise 'planning, ...'?" },
              },
              explanation: {
                en: "The five parts are planning, creating, publishing, engaging and measuring.",
                ur: "Paanch hissay hain: planning, banana, publish karna, engage karna aur measure karna.",
              },
            },
            {
              slug: "smm-1-1-q4",
              type: "scenario",
              checkType: "choice",
              difficulty: 2,
              scenario: {
                en: "A Karachi shoe shop gets 30 DMs a day asking for prices. Replies take two days. Sales from Instagram are falling.",
                ur: "Karachi ki ek joote ki dukaan ko roz 30 DMs aate hain jin mein price poocha jata hai. Jawab do din mein jata hai. Instagram se sales kam ho rahi hain.",
              },
              question: { en: "What should the social media manager fix first?", ur: "Social media manager ko pehle kya theek karna chahiye?" },
              options: [
                { id: "a", text: { en: "Post more photos every day", ur: "Roz zyada photos post karein" } },
                { id: "b", text: { en: "Reply faster and add prices in posts or a saved reply", ur: "Jaldi jawab dein aur price post mein ya saved reply mein daalein" } },
                { id: "c", text: { en: "Change the logo", ur: "Logo badal dein" } },
                { id: "d", text: { en: "Stop using Instagram", ur: "Instagram band kar dein" } },
              ],
              correctAnswer: "b",
              explanation: {
                en: "The problem is slow engagement. Faster replies and clear prices fix the leak before more posting.",
                ur: "Masla der se engagement hai. Pehle jaldi jawab aur saaf price se yeh masla hal karein, phir zyada posting.",
              },
            },
          ],
        },
        {
          slug: "smart-goals",
          title: { en: "Setting SMART goals", ur: "SMART goals set karna" },
          minutes: 6,
          objectives: [
            { en: "Explain what SMART stands for", ur: "SMART ka matlab samjha saken" },
            { en: "Turn a vague goal into a SMART goal", ur: "Ek mubham goal ko SMART goal mein badal saken" },
          ],
          explanation: [
            {
              en: "'We want more followers' is a wish, not a goal. A SMART goal is Specific, Measurable, Achievable, Relevant and Time-bound.",
              ur: "'Humein zyada followers chahiye' ek khwahish hai, goal nahi. SMART goal Specific, Measurable, Achievable, Relevant aur Time-bound hota hai.",
            },
            {
              en: "Specific says exactly what. Measurable gives a number. Achievable is realistic for your budget and team. Relevant connects to the business. Time-bound has a deadline.",
              ur: "Specific batata hai ke bilkul kya. Measurable mein number hota hai. Achievable aap ke budget aur team ke hisaab se mumkin ho. Relevant business se juda ho. Time-bound ki deadline ho.",
            },
          ],
          example: {
            title: { en: "From wish to goal", ur: "Khwahish se goal tak" },
            body: {
              en: "Vague: 'Get more customers on Instagram.' SMART: 'Get 40 orders through Instagram DMs for our Lahore bakery by 31 March, by posting 4 times a week and replying to every DM within one hour.'",
              ur: "Mubham: 'Instagram par zyada customers lao.' SMART: '31 March tak hamari Lahore bakery ke liye Instagram DMs se 40 orders lana, hafte mein 4 posts aur har DM ka ek ghante mein jawab de kar.'",
            },
          },
          takeaways: [
            { en: "A goal needs a number and a deadline.", ur: "Goal mein number aur deadline zaroor ho." },
            { en: "Link the goal to a business result, not only likes.", ur: "Goal ko business result se jorein, sirf likes se nahi." },
          ],
          exercises: [
            {
              slug: "smm-1-2-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Which goal is SMART?", ur: "Kaun sa goal SMART hai?" },
              options: [
                { id: "a", text: { en: "Become famous on TikTok", ur: "TikTok par mashhoor ho jana" } },
                { id: "b", text: { en: "Get more likes", ur: "Zyada likes lena" } },
                { id: "c", text: { en: "Get 25 WhatsApp orders from Instagram by 30 June", ur: "30 June tak Instagram se 25 WhatsApp orders lena" } },
                { id: "d", text: { en: "Post a lot this year", ur: "Is saal bohat post karna" } },
              ],
              correctAnswer: "c",
              explanation: { en: "It is specific, has a number, and has a deadline.", ur: "Yeh specific hai, is mein number hai aur deadline bhi." },
            },
            {
              slug: "smm-1-2-q2",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "'Increase followers' is a complete SMART goal.", ur: "'Followers barhao' ek mukammal SMART goal hai." },
              options: [
                { id: "true", text: { en: "True", ur: "Sahi" } },
                { id: "false", text: { en: "False", ur: "Ghalat" } },
              ],
              correctAnswer: "false",
              explanation: { en: "It has no number and no deadline.", ur: "Is mein na number hai na deadline." },
            },
            {
              slug: "s1",
              type: "short",
              checkType: "rubric",
              difficulty: 2,
              question: {
                en: "Rewrite this vague goal as a SMART goal for a small clothing shop in Lahore: 'We want more followers.'",
                ur: "Is mubham goal ko Lahore ki ek chhoti kapron ki dukaan ke liye SMART goal mein likhein: 'Humein zyada followers chahiye.'",
              },
              placeholder: { en: "Write your SMART goal in one or two sentences.", ur: "Apna SMART goal ek ya do jumlon mein likhein." },
              correctAnswer: "A goal with a specific outcome, a number, a realistic plan, a business link and a deadline.",
              criteria: {
                minWords: 8,
                points: [
                  { any: ["follower", "order", "sale", "visit", "message", "dm", "customer"], label: { en: "a specific outcome", ur: "specific nateeja" }, fix: { en: "Say exactly what you want, for example followers or orders.", ur: "Saaf likhein ke kya chahiye, jaise followers ya orders." } },
                  { any: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "%"], label: { en: "a number", ur: "ek number" }, fix: { en: "Add a number, for example 500 new followers.", ur: "Number shamil karein, jaise 500 naye followers." } },
                  { any: ["by ", "within", "month", "week", "june", "march", "december", "eid", "ramzan", "tak", "mahine", "hafte", "din"], label: { en: "a deadline", ur: "deadline" }, fix: { en: "Add a deadline, for example 'by 30 June'.", ur: "Deadline likhein, jaise '30 June tak'." } },
                  { any: ["post", "reel", "story", "reply", "ads", "boost", "collab", "giveaway", "kar ke", "kar k"], label: { en: "how you will do it", ur: "kaise karenge" }, fix: { en: "Say how, for example 'by posting 3 reels a week'.", ur: "Batayein kaise, jaise 'hafte mein 3 reels post kar ke'." } },
                ],
                followUp: { en: "What number do you want to reach, and by which date?", ur: "Aap kis number tak pohanchna chahte hain, aur kis tareekh tak?" },
              },
              explanation: {
                en: "Example: 'Grow from 1,200 to 2,000 Instagram followers by 30 June by posting 3 reels a week about new arrivals.'",
                ur: "Misal: '30 June tak Instagram followers 1,200 se 2,000 karna, hafte mein naye arrivals ki 3 reels post kar ke.'",
              },
            },
            {
              slug: "smm-1-2-q4",
              type: "scenario",
              checkType: "choice",
              difficulty: 2,
              scenario: {
                en: "A Karachi tuition centre sets the goal: 'Get 50 admissions enquiries from Facebook in August.' They have a budget of PKR 5,000.",
                ur: "Karachi ka ek tuition centre goal rakhta hai: 'August mein Facebook se 50 admission enquiries lena.' Budget PKR 5,000 hai.",
              },
              question: { en: "Which SMART letter should they check most carefully?", ur: "Unhein SMART ka kaun sa harf sab se dhyan se check karna chahiye?" },
              options: [
                { id: "a", text: { en: "Achievable: is 50 realistic with PKR 5,000?", ur: "Achievable: kya PKR 5,000 mein 50 mumkin hai?" } },
                { id: "b", text: { en: "Time-bound: it has no deadline", ur: "Time-bound: is ki deadline nahi" } },
                { id: "c", text: { en: "Measurable: it has no number", ur: "Measurable: is mein number nahi" } },
              ],
              correctAnswer: "a",
              explanation: {
                en: "It already has a number and a month. The open question is whether the budget can deliver it.",
                ur: "Is mein number aur mahina dono hain. Asal sawal yeh hai ke kya budget is ke liye kaafi hai.",
              },
            },
          ],
        },
        {
          slug: "know-your-audience",
          title: { en: "Knowing your audience", ur: "Apni audience ko janna" },
          minutes: 5,
          objectives: [
            { en: "Describe a target audience with simple details", ur: "Target audience ko aasaan details se bayan kar saken" },
            { en: "Write a short audience persona", ur: "Ek chhota audience persona likh saken" },
          ],
          explanation: [
            {
              en: "You cannot talk to everyone. A target audience is the group most likely to buy. Describe them with age, city, interests, problems and where they spend time online.",
              ur: "Aap har kisi se baat nahi kar sakte. Target audience woh group hai jo sab se zyada khareedega. Unhein umar, sheher, shauq, masail aur online kahan waqt guzarte hain, se bayan karein.",
            },
            {
              en: "A persona is a short profile of one typical customer. It helps you choose words, platforms and posting times.",
              ur: "Persona ek aam customer ka chhota profile hai. Is se alfaaz, platforms aur posting ka waqt chunna aasaan hota hai.",
            },
          ],
          example: {
            title: { en: "Persona: Ayesha, 21", ur: "Persona: Ayesha, 21" },
            body: {
              en: "Ayesha is a university student in Lahore. She uses Instagram and TikTok most in the evening, has a small budget, and wants affordable trendy clothes for events. She trusts reviews from friends.",
              ur: "Ayesha Lahore ki university student hai. Woh shaam ko Instagram aur TikTok sab se zyada use karti hai, budget kam hai, aur events ke liye sasta trendy libaas chahti hai. Woh doston ke reviews par bharosa karti hai.",
            },
          },
          takeaways: [
            { en: "Describe who buys, not everyone.", ur: "Woh batayein jo khareedta hai, har koi nahi." },
            { en: "Include age, city, interests, problems and platforms.", ur: "Umar, sheher, shauq, masail aur platforms shamil karein." },
          ],
          exercises: [
            {
              slug: "smm-1-3-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Which is the best target audience for a budget phone repair shop in Rawalpindi?", ur: "Rawalpindi ki ek sasti phone repair dukaan ke liye behtareen target audience kaun si hai?" },
              options: [
                { id: "a", text: { en: "Everyone in Pakistan", ur: "Pakistan mein har koi" } },
                { id: "b", text: { en: "Students and young workers in Rawalpindi and Islamabad with older phones", ur: "Rawalpindi aur Islamabad ke students aur naujawan workers jin ke phone purane hain" } },
                { id: "c", text: { en: "Luxury car owners in Dubai", ur: "Dubai mein mehngi gaariyon ke maalik" } },
              ],
              correctAnswer: "b",
              explanation: { en: "It names a city, an age group and a need.", ur: "Is mein sheher, umar ka group aur zaroorat teeno hain." },
            },
            {
              slug: "smm-1-3-q2",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "A persona describes one typical customer.", ur: "Persona ek aam customer ko bayan karta hai." },
              options: [
                { id: "true", text: { en: "True", ur: "Sahi" } },
                { id: "false", text: { en: "False", ur: "Ghalat" } },
              ],
              correctAnswer: "true",
              explanation: { en: "A persona is a short profile of one typical buyer.", ur: "Persona ek aam khareedar ka chhota profile hai." },
            },
            {
              slug: "smm-1-3-q3",
              type: "short",
              checkType: "rubric",
              difficulty: 2,
              question: {
                en: "Write a 2 to 3 sentence persona for a customer of a Karachi biryani delivery service.",
                ur: "Karachi ki biryani delivery service ke customer ka 2 se 3 jumlon ka persona likhein.",
              },
              placeholder: { en: "Name, age, city, what they want, where they are online...", ur: "Naam, umar, sheher, kya chahte hain, online kahan hain..." },
              correctAnswer: "Persona with age, location, need and platform.",
              criteria: {
                minWords: 12,
                points: [
                  { any: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "age", "year", "saal", "student", "mother", "office", "worker", "family"], label: { en: "age or life stage", ur: "umar ya zindagi ka marhala" }, fix: { en: "Add an age or life stage, for example '28, office worker'.", ur: "Umar ya marhala likhein, jaise '28, office worker'." } },
                  { any: ["karachi", "dha", "gulshan", "clifton", "nazimabad", "johar", "area", "city"], label: { en: "location", ur: "location" }, fix: { en: "Add where they live, for example Gulshan-e-Iqbal.", ur: "Likhein woh kahan rehte hain, jaise Gulshan-e-Iqbal." } },
                  { any: ["want", "need", "quick", "fast", "cheap", "afford", "busy", "hungry", "chahi", "jaldi", "sasta", "budget", "lunch", "dinner"], label: { en: "need or problem", ur: "zaroorat ya masla" }, fix: { en: "Add what they need, for example a quick lunch at work.", ur: "Zaroorat likhein, jaise kaam par jaldi lunch." } },
                  { any: ["instagram", "facebook", "tiktok", "whatsapp", "foodpanda", "youtube", "online", "app"], label: { en: "platform", ur: "platform" }, fix: { en: "Add where they spend time online, for example Instagram.", ur: "Likhein woh online kahan hote hain, jaise Instagram." } },
                ],
                followUp: { en: "Where does this customer spend time online, and what do they need most?", ur: "Yeh customer online kahan waqt guzarta hai, aur use sab se zyada kya chahiye?" },
              },
              explanation: {
                en: "Example: 'Bilal, 27, works in an office on Shahrah-e-Faisal. He wants a quick, affordable lunch and orders through WhatsApp or Foodpanda. He scrolls Instagram on his break.'",
                ur: "Misal: 'Bilal, 27, Shahrah-e-Faisal par office mein kaam karta hai. Use jaldi aur sasta lunch chahiye aur WhatsApp ya Foodpanda se order karta hai. Break mein Instagram dekhta hai.'",
              },
            },
            {
              slug: "smm-1-3-q4",
              type: "scenario",
              checkType: "choice",
              difficulty: 2,
              scenario: {
                en: "Your persona says your customers are working mothers in Islamabad who check their phones after 9 pm.",
                ur: "Aap ke persona ke mutabiq customers Islamabad ki working mothers hain jo raat 9 baje ke baad phone dekhti hain.",
              },
              question: { en: "What is the smartest posting decision?", ur: "Posting ka sab se samajhdar faisla kya hai?" },
              options: [
                { id: "a", text: { en: "Post at 9:30 pm", ur: "Raat 9:30 baje post karein" } },
                { id: "b", text: { en: "Post at 10 am", ur: "Subah 10 baje post karein" } },
                { id: "c", text: { en: "Post at random times", ur: "Kisi bhi waqt post karein" } },
              ],
              correctAnswer: "a",
              explanation: { en: "Post when your persona is online.", ur: "Tab post karein jab aap ka persona online ho." },
            },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------ Module 2 (sample)
    {
      slug: "platforms",
      title: { en: "Understanding Social Media Platforms", ur: "Social Media Platforms ko Samajhna" },
      description: {
        en: "Instagram, Facebook, TikTok, WhatsApp Business and LinkedIn: who uses them and what works.",
        ur: "Instagram, Facebook, TikTok, WhatsApp Business aur LinkedIn: kaun use karta hai aur kya chalta hai.",
      },
      contentLevel: "sample",
      lessons: [
        {
          slug: "choosing-platforms",
          title: { en: "Choosing the right platform", ur: "Sahi platform chunna" },
          minutes: 4,
          objectives: [
            { en: "Match a business to the right platform", ur: "Business ko sahi platform se match kar saken" },
          ],
          explanation: [
            {
              en: "Instagram suits visual products like food and clothes. Facebook reaches families and older buyers. TikTok suits short fun videos. WhatsApp Business is for orders and customer service. LinkedIn is for jobs and B2B services.",
              ur: "Instagram khane aur kapron jaisi visual cheezon ke liye acha hai. Facebook families aur barri umar ke logon tak pohanchta hai. TikTok chhoti mazedaar videos ke liye. WhatsApp Business orders aur customer service ke liye. LinkedIn jobs aur B2B services ke liye.",
            },
          ],
          example: {
            title: { en: "Two businesses, two choices", ur: "Do business, do faislay" },
            body: {
              en: "A Multan mango seller uses WhatsApp Business for orders and Facebook for families. A Lahore sneaker reseller uses Instagram and TikTok.",
              ur: "Multan ka aam bechne wala orders ke liye WhatsApp Business aur families ke liye Facebook use karta hai. Lahore ka sneaker reseller Instagram aur TikTok use karta hai.",
            },
          },
          takeaways: [
            { en: "Go where your audience already is.", ur: "Wahan jayein jahan aap ki audience pehle se hai." },
          ],
          exercises: [
            {
              slug: "smm-2-1-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Which platform is best for a B2B accounting service in Karachi?", ur: "Karachi ki B2B accounting service ke liye kaun sa platform behtar hai?" },
              options: [
                { id: "a", text: { en: "TikTok", ur: "TikTok" } },
                { id: "b", text: { en: "LinkedIn", ur: "LinkedIn" } },
                { id: "c", text: { en: "Snapchat", ur: "Snapchat" } },
              ],
              correctAnswer: "b",
              explanation: { en: "Business decision makers are on LinkedIn.", ur: "Business ke faislay karne wale LinkedIn par hote hain." },
            },
            {
              slug: "smm-2-1-q2",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "WhatsApp Business is useful for taking orders and answering customers.", ur: "WhatsApp Business orders lene aur customers ko jawab dene ke liye mufeed hai." },
              options: [
                { id: "true", text: { en: "True", ur: "Sahi" } },
                { id: "false", text: { en: "False", ur: "Ghalat" } },
              ],
              correctAnswer: "true",
              explanation: { en: "It has catalogues, quick replies and labels for orders.", ur: "Is mein catalogue, quick replies aur orders ke labels hote hain." },
            },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------ Module 3
    {
      slug: "content-planning",
      title: { en: "Content Planning and Content Calendars", ur: "Content Planning aur Content Calendar" },
      description: {
        en: "Content pillars, weekly calendars, and planning around Ramzan, Eid and sale days.",
        ur: "Content pillars, weekly calendar, aur Ramzan, Eid aur sale ke dinon ke hisaab se planning.",
      },
      contentLevel: "full",
      lessons: [
        {
          slug: "content-pillars",
          title: { en: "Content pillars", ur: "Content pillars" },
          minutes: 5,
          objectives: [
            { en: "Explain what content pillars are", ur: "Content pillars kya hain, samjha saken" },
            { en: "Choose three pillars for a small business", ur: "Chhote business ke liye teen pillars chun saken" },
          ],
          explanation: [
            {
              en: "Content pillars are 3 to 5 main themes you post about again and again. They stop you from asking 'what do I post today?' every morning.",
              ur: "Content pillars 3 se 5 main mauzu hain jin par aap baar baar post karte hain. In se har subah 'aaj kya post karoon?' ka sawal khatam ho jata hai.",
            },
            {
              en: "A good mix: show the product, teach something useful, show behind the scenes, and share customer stories. Avoid making every post a sales post.",
              ur: "Acha mix: product dikhayein, kuch mufeed sikhayein, behind the scenes dikhayein, aur customers ki kahaniyan share karein. Har post ko sales post na banayein.",
            },
          ],
          example: {
            title: { en: "Pillars for a Karachi skincare brand", ur: "Karachi ke skincare brand ke pillars" },
            body: {
              en: "1. Product: new face wash with price in PKR. 2. Education: skincare tips for humid Karachi weather. 3. Behind the scenes: packing orders. 4. Reviews: real customer before-and-after (with permission).",
              ur: "1. Product: naya face wash, price PKR mein. 2. Education: Karachi ke humid mausam ke liye skincare tips. 3. Behind the scenes: orders pack karna. 4. Reviews: asal customer ka before-after (ijazat ke saath).",
            },
          },
          takeaways: [
            { en: "Pick 3 to 5 pillars and rotate them.", ur: "3 se 5 pillars chunein aur baari baari use karein." },
            { en: "Mix selling with teaching and stories.", ur: "Bechne ke saath sikhana aur kahaniyan bhi milayein." },
          ],
          exercises: [
            {
              slug: "smm-3-1-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "What is a content pillar?", ur: "Content pillar kya hai?" },
              options: [
                { id: "a", text: { en: "A paid ad", ur: "Ek paid ad" } },
                { id: "b", text: { en: "A main theme you post about regularly", ur: "Ek main mauzu jis par aap baqaida post karte hain" } },
                { id: "c", text: { en: "A type of hashtag", ur: "Hashtag ki ek qisam" } },
              ],
              correctAnswer: "b",
              explanation: { en: "Pillars are repeating themes that guide what you post.", ur: "Pillars dohraye jane wale mauzu hain jo batate hain ke kya post karna hai." },
            },
            {
              slug: "smm-3-1-q2",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Every post should be a sales post with a discount.", ur: "Har post discount wali sales post honi chahiye." },
              options: [
                { id: "true", text: { en: "True", ur: "Sahi" } },
                { id: "false", text: { en: "False", ur: "Ghalat" } },
              ],
              correctAnswer: "false",
              explanation: { en: "Too many sales posts tire people. Mix in useful and personal content.", ur: "Bohat zyada sales posts se log thak jate hain. Mufeed aur zaati content bhi milayein." },
            },
            {
              slug: "s2",
              type: "short",
              checkType: "rubric",
              difficulty: 2,
              question: {
                en: "Suggest three content pillars for a small clothing brand in Karachi, with one post idea for each.",
                ur: "Karachi ke ek chhote clothing brand ke liye teen content pillars likhein, aur har ek ke liye ek post ka idea.",
              },
              placeholder: { en: "1. Pillar: ... Post idea: ...", ur: "1. Pillar: ... Post idea: ..." },
              correctAnswer: "Three distinct pillars (for example product, styling tips, behind the scenes, customer stories) each with a matching post idea.",
              criteria: {
                minWords: 15,
                points: [
                  { any: ["product", "collection", "new arrival", "launch", "lawn", "kurta", "dress"], label: { en: "a product pillar", ur: "product pillar" }, fix: { en: "Include a product pillar, for example new arrivals.", ur: "Product pillar shamil karein, jaise naye arrivals." } },
                  { any: ["tip", "styl", "how to", "guide", "educat", "kaise", "idea"], label: { en: "a useful or educational pillar", ur: "mufeed ya sikhane wala pillar" }, fix: { en: "Add a useful pillar, for example styling tips for Eid.", ur: "Mufeed pillar shamil karein, jaise Eid ke styling tips." } },
                  { any: ["behind", "team", "story", "review", "customer", "bts", "process", "making"], label: { en: "a people or story pillar", ur: "logon ya kahani wala pillar" }, fix: { en: "Add a people pillar, for example behind the scenes or customer reviews.", ur: "Logon wala pillar shamil karein, jaise behind the scenes ya reviews." } },
                  { any: ["post", "reel", "carousel", "story", "video", "photo"], label: { en: "a post idea for each pillar", ur: "har pillar ke liye post idea" }, fix: { en: "Give a concrete post idea, for example 'a reel showing 3 ways to style one kurta'.", ur: "Pakka post idea dein, jaise 'ek kurta 3 tareeqon se style karne ki reel'." } },
                ],
                followUp: { en: "Can you list your three pillars as 1, 2, 3 with one post idea next to each?", ur: "Kya aap teen pillars 1, 2, 3 ki tarah likh kar har ek ke saath post idea de sakte hain?" },
              },
              explanation: {
                en: "Example: 1. New arrivals: carousel of the Eid lawn collection with prices. 2. Styling tips: reel on 3 ways to wear one dupatta. 3. Behind the scenes: story of the tailor finishing an order.",
                ur: "Misal: 1. Naye arrivals: Eid lawn collection ka carousel prices ke saath. 2. Styling tips: ek dupatta 3 tareeqon se pehnne ki reel. 3. Behind the scenes: darzi ka order mukammal karne ki story.",
              },
            },
            {
              slug: "smm-3-1-q4",
              type: "scenario",
              checkType: "choice",
              difficulty: 2,
              scenario: {
                en: "A Lahore gym posts only discount offers. Engagement keeps dropping.",
                ur: "Lahore ka ek gym sirf discount offers post karta hai. Engagement kam hoti ja rahi hai.",
              },
              question: { en: "Which new pillar would help most?", ur: "Kaun sa naya pillar sab se zyada madad karega?" },
              options: [
                { id: "a", text: { en: "More discount posts", ur: "Aur discount posts" } },
                { id: "b", text: { en: "Short workout tips and member success stories", ur: "Chhote workout tips aur members ki kamyabi ki kahaniyan" } },
                { id: "c", text: { en: "Posting the same photo daily", ur: "Roz wohi photo post karna" } },
              ],
              correctAnswer: "b",
              explanation: { en: "Useful tips and real stories give people a reason to follow beyond sales.", ur: "Mufeed tips aur asal kahaniyan logon ko sales ke ilawa bhi follow karne ki wajah deti hain." },
            },
          ],
        },
        {
          slug: "content-calendar",
          title: { en: "Building a content calendar", ur: "Content calendar banana" },
          minutes: 6,
          objectives: [
            { en: "List what goes into a content calendar", ur: "Content calendar mein kya hota hai, bata saken" },
            { en: "Plan one week of posts", ur: "Ek hafte ki posts plan kar saken" },
          ],
          explanation: [
            {
              en: "A content calendar is a simple table of what you will post and when. Columns: date, day, platform, pillar, post type (reel, carousel, story), caption idea, time, and status.",
              ur: "Content calendar ek aasaan table hai ke aap kya aur kab post karenge. Columns: tareekh, din, platform, pillar, post ki qisam (reel, carousel, story), caption idea, waqt, aur status.",
            },
            {
              en: "Start small: 3 to 4 posts a week you can keep up is better than 14 you cannot. Use a Google Sheet so the team can see it.",
              ur: "Chhota shuru karein: hafte mein 3 se 4 posts jo aap barqarar rakh saken, 14 se behtar hain jo na ho saken. Google Sheet use karein taake team dekh sake.",
            },
          ],
          example: {
            title: { en: "A café in Gulberg, one week", ur: "Gulberg ka café, ek hafta" },
            body: {
              en: "Mon 6 pm: reel of the new iced coffee (product). Wed 1 pm: carousel 'How we brew' (education). Fri 8 pm: story poll 'Chai or coffee?' (engagement). Sun 5 pm: customer photo repost (reviews).",
              ur: "Peer shaam 6: naye iced coffee ki reel (product). Budh dopahar 1: carousel 'Hum kaise banate hain' (education). Juma raat 8: story poll 'Chai ya coffee?' (engagement). Itwaar shaam 5: customer photo repost (reviews).",
            },
          },
          takeaways: [
            { en: "Plan date, platform, pillar, format and time.", ur: "Tareekh, platform, pillar, format aur waqt plan karein." },
            { en: "Consistency beats volume.", ur: "Baqaidgi zyada posts se behtar hai." },
          ],
          exercises: [
            {
              slug: "smm-3-2-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Which column is LEAST needed in a basic content calendar?", ur: "Basic content calendar mein kaun sa column sab se kam zaroori hai?" },
              options: [
                { id: "a", text: { en: "Posting time", ur: "Posting ka waqt" } },
                { id: "b", text: { en: "Content pillar", ur: "Content pillar" } },
                { id: "c", text: { en: "Competitor's home address", ur: "Competitor ke ghar ka pata" } },
                { id: "d", text: { en: "Post type", ur: "Post ki qisam" } },
              ],
              correctAnswer: "c",
              explanation: { en: "Time, pillar and post type guide the plan. A competitor's address does not.", ur: "Waqt, pillar aur post ki qisam plan banati hain. Competitor ka pata nahi." },
            },
            {
              slug: "smm-3-2-q2",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Posting 3 times a week consistently is better than 14 posts one week and none the next.", ur: "Hafte mein baqaida 3 posts, ek hafte 14 aur agle hafte zero se behtar hain." },
              options: [
                { id: "true", text: { en: "True", ur: "Sahi" } },
                { id: "false", text: { en: "False", ur: "Ghalat" } },
              ],
              correctAnswer: "true",
              explanation: { en: "Algorithms and audiences reward consistency.", ur: "Algorithm aur audience dono baqaidgi ko pasand karte hain." },
            },
            {
              slug: "s3",
              type: "short",
              checkType: "rubric",
              difficulty: 3,
              question: {
                en: "Plan 3 Instagram posts for one week for a small café in Lahore. For each post give the day, time, post type and idea.",
                ur: "Lahore ke ek chhote café ke liye ek hafte ki 3 Instagram posts plan karein. Har post ka din, waqt, post ki qisam aur idea likhein.",
              },
              placeholder: { en: "Monday 6 pm, reel: ...", ur: "Peer shaam 6, reel: ..." },
              correctAnswer: "Three posts each with a day, a time, a format and an idea.",
              criteria: {
                minWords: 15,
                points: [
                  { any: ["mon", "tue", "wed", "thu", "fri", "sat", "sun", "peer", "mangal", "budh", "jumerat", "juma", "hafta", "itwar"], label: { en: "days", ur: "din" }, fix: { en: "Give a day for each post.", ur: "Har post ka din likhein." } },
                  { any: ["am", "pm", ":", "baje", "subah", "shaam", "raat", "dopahar", "evening", "morning", "night"], label: { en: "posting times", ur: "posting ka waqt" }, fix: { en: "Add a time for each post, for example 7 pm.", ur: "Har post ka waqt likhein, jaise shaam 7 baje." } },
                  { any: ["reel", "carousel", "story", "photo", "video", "post", "poll", "live"], label: { en: "post types", ur: "post ki qisam" }, fix: { en: "Say the format, for example reel or carousel.", ur: "Format likhein, jaise reel ya carousel." } },
                  { any: ["coffee", "chai", "menu", "cake", "breakfast", "customer", "barista", "deal", "offer", "new", "review"], label: { en: "a clear idea for each post", ur: "har post ka saaf idea" }, fix: { en: "Say what each post shows, for example the new breakfast menu.", ur: "Likhein har post kya dikhayegi, jaise naya breakfast menu." } },
                ],
                followUp: { en: "Which day and time will each of your three posts go out?", ur: "Aap ki teeno posts kis din aur kis waqt jayengi?" },
              },
              explanation: {
                en: "Example: Mon 6 pm reel of the new cold coffee. Wed 1 pm carousel of the lunch deal (PKR 850). Sat 8 pm story poll 'Which cake next?'.",
                ur: "Misal: Peer shaam 6 naye cold coffee ki reel. Budh dopahar 1 lunch deal (PKR 850) ka carousel. Hafta raat 8 story poll 'Agla cake kaun sa?'.",
              },
            },
            {
              slug: "smm-3-2-q4",
              type: "scenario",
              checkType: "choice",
              difficulty: 2,
              scenario: {
                en: "A student team manages a Faisalabad textile page. Posts are often late because nobody knows who writes captions.",
                ur: "Students ki team Faisalabad ke textile page ko manage karti hai. Posts aksar late hoti hain kyunke kisi ko pata nahi caption kaun likhega.",
              },
              question: { en: "What should they add to the calendar?", ur: "Unhein calendar mein kya shamil karna chahiye?" },
              options: [
                { id: "a", text: { en: "An owner and status column for each post", ur: "Har post ke liye owner aur status ka column" } },
                { id: "b", text: { en: "More hashtags", ur: "Zyada hashtags" } },
                { id: "c", text: { en: "A bigger logo", ur: "Bara logo" } },
              ],
              correctAnswer: "a",
              explanation: { en: "Owner and status columns make it clear who does what and what is done.", ur: "Owner aur status ke columns se pata chalta hai kaun kya karega aur kya ho chuka." },
            },
          ],
        },
        {
          slug: "seasonal-planning",
          title: { en: "Planning around Ramzan, Eid and sale days", ur: "Ramzan, Eid aur sale ke dinon ki planning" },
          minutes: 5,
          objectives: [
            { en: "List key Pakistani dates for content", ur: "Content ke liye Pakistan ki aham tareekhein bata saken" },
            { en: "Adjust posting times for Ramzan", ur: "Ramzan mein posting ka waqt badal saken" },
          ],
          explanation: [
            {
              en: "Plan big moments 3 to 4 weeks early: Ramzan, Eid ul Fitr, Eid ul Adha, 14 August, wedding season, and online sale days like Daraz 11.11.",
              ur: "Bare mauqon ki planning 3 se 4 hafte pehle karein: Ramzan, Eid ul Fitr, Eid ul Adha, 14 August, shaadiyon ka season, aur Daraz 11.11 jaise online sale ke din.",
            },
            {
              en: "In Ramzan, people are online after iftar and late at night before sehri. Move posts to those times and be respectful in tone.",
              ur: "Ramzan mein log iftar ke baad aur raat der tak sehri se pehle online hote hain. Posts in auqaat par le jayein aur andaaz ehteram wala rakhein.",
            },
          ],
          example: {
            title: { en: "Ramzan plan for a dates seller", ur: "Khajoor bechne wale ka Ramzan plan" },
            body: {
              en: "Two weeks before Ramzan: teaser posts and a pre-order offer. During Ramzan: posts at 9:30 pm after taraweeh, iftar recipe reels. Last 10 days: Eid gift boxes in PKR 1,500 and PKR 3,000 sizes.",
              ur: "Ramzan se do hafte pehle: teaser posts aur pre-order offer. Ramzan mein: taraweeh ke baad raat 9:30 posts, iftar recipe reels. Aakhri 10 din: PKR 1,500 aur PKR 3,000 ke Eid gift box.",
            },
          },
          takeaways: [
            { en: "Plan seasonal content weeks in advance.", ur: "Mausami content hafton pehle plan karein." },
            { en: "Change posting times when routines change.", ur: "Jab logon ka routine badle to posting ka waqt bhi badlein." },
          ],
          exercises: [
            {
              slug: "smm-3-3-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "During Ramzan, when are many people most active online?", ur: "Ramzan mein zyada log kab online active hote hain?" },
              options: [
                { id: "a", text: { en: "11 am to 2 pm", ur: "Subah 11 se dopahar 2" } },
                { id: "b", text: { en: "After iftar and late night", ur: "Iftar ke baad aur raat der tak" } },
                { id: "c", text: { en: "Exactly at iftar time", ur: "Bilkul iftar ke waqt" } },
              ],
              correctAnswer: "b",
              explanation: { en: "Routines shift. Evenings after iftar and late nights see the most activity.", ur: "Routine badal jata hai. Iftar ke baad aur raat der tak sab se zyada activity hoti hai." },
            },
            {
              slug: "smm-3-3-q2",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "You should start planning Eid content on Chand Raat.", ur: "Eid ka content Chand Raat ko plan karna shuru karna chahiye." },
              options: [
                { id: "true", text: { en: "True", ur: "Sahi" } },
                { id: "false", text: { en: "False", ur: "Ghalat" } },
              ],
              correctAnswer: "false",
              explanation: { en: "Start 3 to 4 weeks early so content and stock are ready.", ur: "3 se 4 hafte pehle shuru karein taake content aur stock tayyar ho." },
            },
            {
              slug: "smm-3-3-q3",
              type: "short",
              checkType: "rubric",
              difficulty: 2,
              question: {
                en: "Name three dates or seasons a Pakistani online shop should plan content for, and say one reason for one of them.",
                ur: "Teen tareekhein ya season batayein jin ke liye Pakistani online shop ko content plan karna chahiye, aur kisi ek ki wajah likhein.",
              },
              placeholder: { en: "Ramzan, ...", ur: "Ramzan, ..." },
              correctAnswer: "Three of Ramzan, Eid, 14 August, 11.11, wedding season, with a reason.",
              criteria: {
                minWords: 6,
                points: [
                  { any: ["ramzan", "ramadan"], label: { en: "Ramzan", ur: "Ramzan" }, fix: { en: "Ramzan is one of the biggest seasons. Include it.", ur: "Ramzan sab se bare seasons mein se hai. Ise shamil karein." } },
                  { any: ["eid"], label: { en: "Eid", ur: "Eid" }, fix: { en: "Include Eid ul Fitr or Eid ul Adha.", ur: "Eid ul Fitr ya Eid ul Adha shamil karein." } },
                  { any: ["14 aug", "independence", "azadi", "11.11", "11/11", "daraz", "wedding", "shaadi", "black friday", "white friday", "new year", "back to school", "winter", "summer"], label: { en: "another key date", ur: "ek aur aham tareekh" }, fix: { en: "Add another date such as 14 August or Daraz 11.11.", ur: "Ek aur tareekh shamil karein jaise 14 August ya Daraz 11.11." } },
                  { any: ["because", "since", "sale", "shopping", "gift", "buy", "kyunke", "kyun ke", "demand", "online"], label: { en: "a reason", ur: "wajah" }, fix: { en: "Add a reason, for example 'people shop for Eid gifts'.", ur: "Wajah likhein, jaise 'log Eid ke tohfe khareedte hain'." } },
                ],
              },
              explanation: {
                en: "Good answer: Ramzan, Eid ul Fitr and Daraz 11.11, because shopping and gifting go up sharply.",
                ur: "Acha jawab: Ramzan, Eid ul Fitr aur Daraz 11.11, kyunke shopping aur tohfon ki kharidari bohat barh jati hai.",
              },
            },
            {
              slug: "smm-3-3-q4",
              type: "scenario",
              checkType: "choice",
              difficulty: 2,
              scenario: {
                en: "It is 1st Ramzan. A Lahore bakery usually posts at 1 pm. Its posts now get very few views.",
                ur: "Pehla Ramzan hai. Lahore ki bakery aam taur par dopahar 1 baje post karti hai. Ab views bohat kam aa rahe hain.",
              },
              question: { en: "What is the best change?", ur: "Behtareen tabdeeli kya hai?" },
              options: [
                { id: "a", text: { en: "Move posts to after iftar, around 9 to 10 pm", ur: "Posts iftar ke baad, taqreeban raat 9 se 10 baje karein" } },
                { id: "b", text: { en: "Post at 1 pm twice", ur: "Dopahar 1 baje do baar post karein" } },
                { id: "c", text: { en: "Stop posting in Ramzan", ur: "Ramzan mein posting band kar dein" } },
              ],
              correctAnswer: "a",
              explanation: { en: "Follow your audience's new routine.", ur: "Apni audience ke naye routine ke mutabiq chalein." },
            },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------ Module 4 (sample)
    {
      slug: "engaging-content",
      title: { en: "Creating Engaging Content", ur: "Dilchasp Content Banana" },
      description: { en: "Hooks, captions and calls to action that get people to act.", ur: "Hooks, captions aur calls to action jo logon ko amal par uksayein." },
      contentLevel: "sample",
      lessons: [
        {
          slug: "hooks-captions-cta",
          title: { en: "Hooks, captions and calls to action", ur: "Hooks, captions aur calls to action" },
          minutes: 4,
          objectives: [{ en: "Write a hook and a clear call to action", ur: "Hook aur saaf call to action likh saken" }],
          explanation: [
            {
              en: "The first line or first 2 seconds is the hook. It must stop the scroll. End with one clear call to action, like 'DM us to order' or 'Tap the link for prices'.",
              ur: "Pehli line ya pehle 2 second hook hain. Inhein scroll rokna chahiye. Aakhir mein ek saaf call to action dein, jaise 'Order ke liye DM karein' ya 'Prices ke liye link dabayein'.",
            },
          ],
          example: {
            title: { en: "Before and after", ur: "Pehle aur baad" },
            body: {
              en: "Before: 'New shirts available.' After: 'Eid in 10 days and nothing to wear? 5 new kurtas under PKR 2,500. DM SIZE to order.'",
              ur: "Pehle: 'Nayi shirts available.' Baad: 'Eid mein 10 din aur pehnne ko kuch nahi? PKR 2,500 se kam mein 5 naye kurte. Order ke liye SIZE DM karein.'",
            },
          },
          takeaways: [{ en: "Hook first, one call to action last.", ur: "Pehle hook, aakhir mein ek call to action." }],
          exercises: [
            {
              slug: "smm-4-1-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Which is the clearest call to action?", ur: "Kaun sa call to action sab se saaf hai?" },
              options: [
                { id: "a", text: { en: "Check it out maybe", ur: "Shayad dekh lein" } },
                { id: "b", text: { en: "DM 'ORDER' on WhatsApp to book yours", ur: "Apna book karne ke liye WhatsApp par 'ORDER' DM karein" } },
                { id: "c", text: { en: "We have things", ur: "Hamare paas cheezein hain" } },
              ],
              correctAnswer: "b",
              explanation: { en: "It says exactly what to do and where.", ur: "Is mein bilkul bataya gaya hai ke kya aur kahan karna hai." },
            },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------ Module 5 (sample)
    {
      slug: "audience-engagement",
      title: { en: "Audience Engagement", ur: "Audience Engagement" },
      description: { en: "Replying to comments and DMs, and handling complaints politely.", ur: "Comments aur DMs ka jawab, aur shikayaton ko tameez se sambhalna." },
      contentLevel: "sample",
      lessons: [
        {
          slug: "replying-well",
          title: { en: "Replying to comments and DMs", ur: "Comments aur DMs ka jawab" },
          minutes: 4,
          objectives: [{ en: "Reply to a complaint politely and move it to DM", ur: "Shikayat ka tameez se jawab de kar DM mein le jana" }],
          explanation: [
            {
              en: "Reply fast, use the person's name, say sorry when something went wrong, and move details like order numbers to DM or WhatsApp.",
              ur: "Jaldi jawab dein, naam lein, ghalti ho to maafi maangein, aur order number jaisi details DM ya WhatsApp par le jayein.",
            },
          ],
          example: {
            title: { en: "A late delivery comment", ur: "Late delivery ka comment" },
            body: {
              en: "'Sorry Hamza, that is not the experience we want for you. Please DM your order number and we will sort it today.'",
              ur: "'Maazrat Hamza, hum aap ke liye aisa tajurba nahi chahte. Apna order number DM karein, hum aaj hi masla hal karenge.'",
            },
          },
          takeaways: [{ en: "Be fast, kind and move details private.", ur: "Jaldi, narmi se, aur details private mein." }],
          exercises: [
            {
              slug: "smm-5-1-q1",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Deleting every negative comment is the best policy.", ur: "Har manfi comment delete kar dena behtareen policy hai." },
              options: [
                { id: "true", text: { en: "True", ur: "Sahi" } },
                { id: "false", text: { en: "False", ur: "Ghalat" } },
              ],
              correctAnswer: "false",
              explanation: { en: "A polite public reply builds trust. Only remove abuse or spam.", ur: "Tameez se public jawab bharosa banata hai. Sirf gaali ya spam hatayein." },
            },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------ Module 6 (sample)
    {
      slug: "analytics-intro",
      title: { en: "Introduction to Social Media Analytics", ur: "Social Media Analytics ka Taaruf" },
      description: { en: "Reach, engagement rate and which numbers really matter.", ur: "Reach, engagement rate aur kaun se numbers asal mein aham hain." },
      contentLevel: "sample",
      lessons: [
        {
          slug: "key-metrics",
          title: { en: "Reach, engagement and what to track", ur: "Reach, engagement aur kya track karein" },
          minutes: 4,
          objectives: [{ en: "Calculate a simple engagement rate", ur: "Aasaan engagement rate nikal saken" }],
          explanation: [
            {
              en: "Reach is how many people saw a post. Engagement is likes, comments, shares and saves. Engagement rate = engagements divided by reach, times 100.",
              ur: "Reach yeh hai ke kitne logon ne post dekhi. Engagement likes, comments, shares aur saves hain. Engagement rate = engagements ko reach se taqseem kar ke 100 se zarb.",
            },
          ],
          example: {
            title: { en: "Quick calculation", ur: "Fori hisaab" },
            body: {
              en: "A post reached 2,000 people and got 100 engagements. Engagement rate = 100 / 2,000 x 100 = 5%.",
              ur: "Ek post 2,000 logon tak pohanchi aur 100 engagements mili. Engagement rate = 100 / 2,000 x 100 = 5%.",
            },
          },
          takeaways: [{ en: "Track rates, not only totals.", ur: "Sirf totals nahi, rates track karein." }],
          exercises: [
            {
              slug: "smm-6-1-q1",
              type: "short",
              checkType: "number",
              difficulty: 2,
              question: {
                en: "A reel reached 4,000 people and got 200 engagements. What is the engagement rate in percent? (number only)",
                ur: "Ek reel 4,000 logon tak pohanchi aur 200 engagements mili. Engagement rate kitne percent hai? (sirf number)",
              },
              placeholder: { en: "e.g. 3", ur: "jaise 3" },
              correctAnswer: 5,
              explanation: { en: "200 / 4,000 x 100 = 5%.", ur: "200 / 4,000 x 100 = 5%." },
            },
          ],
        },
      ],
    },
  ],
};
