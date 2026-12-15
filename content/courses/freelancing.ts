import type { CourseDef } from "../types";

// Freelancing Basics: Fiverr and Upwork.
// Exercises f1, f2, f3 are marked by the n8n workflow. Their question text must
// match the rubric inside n8n. If you change a question here, change n8n too.

const TF = [
  { id: "true", text: { en: "True", ur: "Sahi" } },
  { id: "false", text: { en: "False", ur: "Ghalat" } },
];

export const freelancingCourse: CourseDef = {
  slug: "freelancing-basics",
  name: { en: "Freelancing Basics: Fiverr and Upwork", ur: "Freelancing ki Bunyaad: Fiverr aur Upwork" },
  description: {
    en: "Pick a skill, set up a gig and a profile, write proposals that win, and keep clients happy, from Pakistan.",
    ur: "Skill chunein, gig aur profile banayein, jeetne wale proposals likhein, aur clients ko khush rakhein, Pakistan se.",
  },
  skillCategory: "Freelancing",
  difficulty: "beginner",
  status: "published",
  icon: "briefcase",
  modules: [
    // ------------------------------------------------------------------ Module 1
    {
      slug: "fl-getting-started",
      title: { en: "Getting started", ur: "Shuruaat" },
      description: {
        en: "How freelancing platforms work, how you get paid in Pakistan, and how to choose what to offer.",
        ur: "Freelancing platforms kaise kaam karte hain, Pakistan mein payment kaise milti hai, aur kya offer karna hai.",
      },
      contentLevel: "full",
      lessons: [
        {
          slug: "how-freelancing-works",
          title: { en: "How freelancing works", ur: "Freelancing kaise kaam karti hai" },
          minutes: 5,
          objectives: [
            { en: "Explain the difference between Fiverr and Upwork", ur: "Fiverr aur Upwork ka farq samjha saken" },
            { en: "Understand platform fees before setting a price", ur: "Price rakhne se pehle platform fees samajh saken" },
            { en: "Know the usual ways to get paid in Pakistan", ur: "Pakistan mein payment lene ke aam tareeqay jaan saken" },
          ],
          explanation: [
            {
              en: "A freelancer sells a skill to clients online, one project at a time. On Fiverr you create 'gigs': ready-made services with a fixed price that buyers order. On Upwork, clients post jobs and freelancers send proposals to win them.",
              ur: "Freelancer online clients ko ek ek project kar ke apni skill bechta hai. Fiverr par aap 'gigs' banate hain: fixed price wali tayyar services jo buyers order karte hain. Upwork par clients jobs post karte hain aur freelancers unhein jeetne ke liye proposals bhejte hain.",
            },
            {
              en: "Platforms keep part of every payment. Fiverr keeps 20% of each order, so a $10 gig pays you $8. Upwork also takes a service fee from each payment, so check its current rate before you price your work.",
              ur: "Platforms har payment ka hissa rakhte hain. Fiverr har order ka 20% rakhta hai, yani $10 ki gig par aap ko $8 milte hain. Upwork bhi har payment se service fee leta hai, is liye price rakhne se pehle us ka maujooda rate check karein.",
            },
            {
              en: "Money first stays in your platform balance for a few days. Fiverr earnings are usually withdrawn through Payoneer, and Upwork can pay straight into a Pakistani bank account. Keep a record of every payment for your bank and taxes.",
              ur: "Paise pehle kuch din platform balance mein rehte hain. Fiverr ki kamai aam tor par Payoneer ke zariye nikali jati hai, aur Upwork seedha Pakistani bank account mein bhej sakta hai. Har payment ka record bank aur tax ke liye rakhein.",
            },
          ],
          example: {
            title: { en: "Ali from Multan", ur: "Multan ka Ali" },
            body: {
              en: "Ali, a BBA student in Multan, sells a $15 Fiverr gig for Excel data cleaning. Fiverr keeps $3, so he earns $12 per order. After 14 days the money is available and he withdraws it to Payoneer, then to his bank in PKR.",
              ur: "Multan ka BBA student Ali Fiverr par Excel data cleaning ki $15 ki gig bechta hai. Fiverr $3 rakhta hai, is liye usay har order par $12 milte hain. 14 din baad paise available hote hain aur woh Payoneer, phir apne bank mein PKR mein nikal leta hai.",
            },
          },
          takeaways: [
            { en: "Fiverr: you sell gigs. Upwork: you send proposals for jobs.", ur: "Fiverr: aap gigs bechte hain. Upwork: aap jobs ke liye proposals bhejte hain." },
            { en: "Always price after the platform fee.", ur: "Hamesha platform fee ke baad ka hisaab laga kar price rakhein." },
            { en: "Keep a record of every payment you receive.", ur: "Har milne wali payment ka record rakhein." },
          ],
          exercises: [
            {
              slug: "fl-1-1-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "On which platform do you mainly win work by sending proposals to jobs that clients post?", ur: "Kis platform par aap zyada tar clients ki post ki hui jobs par proposals bhej kar kaam jeette hain?" },
              options: [
                { id: "a", text: { en: "Fiverr", ur: "Fiverr" } },
                { id: "b", text: { en: "Upwork", ur: "Upwork" } },
                { id: "c", text: { en: "Instagram", ur: "Instagram" } },
                { id: "d", text: { en: "Google Drive", ur: "Google Drive" } },
              ],
              correctAnswer: "b",
              explanation: { en: "On Upwork, clients post jobs and you apply with a proposal. On Fiverr, buyers order your gig.", ur: "Upwork par clients jobs post karte hain aur aap proposal ke saath apply karte hain. Fiverr par buyers aap ki gig order karte hain." },
            },
            {
              slug: "fl-1-1-q2",
              type: "mcq",
              checkType: "choice",
              difficulty: 2,
              question: { en: "Your Fiverr gig costs $25. Fiverr keeps 20%. How much do you earn?", ur: "Aap ki Fiverr gig $25 ki hai. Fiverr 20% rakhta hai. Aap ko kitne milenge?" },
              options: [
                { id: "a", text: { en: "$25", ur: "$25" } },
                { id: "b", text: { en: "$20", ur: "$20" } },
                { id: "c", text: { en: "$22.50", ur: "$22.50" } },
                { id: "d", text: { en: "$5", ur: "$5" } },
              ],
              correctAnswer: "b",
              explanation: { en: "20% of $25 is $5, so you keep $20.", ur: "$25 ka 20% $5 hai, is liye aap ke paas $20 bachte hain." },
            },
            {
              slug: "fl-1-1-q3",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Money from a finished order reaches your bank account the same minute the client pays.", ur: "Mukammal order ke paise usi minute bank mein aa jate hain jab client payment karta hai." },
              options: TF,
              correctAnswer: "false",
              explanation: { en: "Earnings wait in your platform balance for some days before you can withdraw them.", ur: "Kamai kuch din platform balance mein rehti hai, phir aap nikal sakte hain." },
            },
          ],
        },
        {
          slug: "choose-your-niche",
          title: { en: "Choosing your skill and niche", ur: "Apni skill aur niche chunna" },
          minutes: 5,
          objectives: [
            { en: "Turn a skill into a clear service", ur: "Skill ko ek wazeh service mein badal saken" },
            { en: "Pick a niche so the right clients find you", ur: "Niche chunein taake sahi clients aap ko dhoondein" },
            { en: "Check demand before you start", ur: "Shuru karne se pehle demand check kar saken" },
          ],
          explanation: [
            {
              en: "Clients do not buy 'skills', they buy results. 'I know Canva' is a skill. 'I design 10 Instagram posts for clothing brands' is a service a client can order.",
              ur: "Clients 'skills' nahi, results khareedte hain. 'Mujhe Canva aata hai' ek skill hai. 'Main clothing brands ke liye 10 Instagram posts design karta hoon' ek service hai jo client order kar sakta hai.",
            },
            {
              en: "A niche is the specific type of client or work you focus on. New freelancers win faster with a narrow niche, such as 'Excel dashboards for small shops' instead of 'all Excel work'.",
              ur: "Niche woh khaas qisam ka client ya kaam hai jis par aap focus karte hain. Naye freelancers tang niche ke saath jaldi jeette hain, jaise 'chhoti dukaanon ke liye Excel dashboards', 'har qisam ka Excel kaam' ki jagah.",
            },
            {
              en: "Before you start, search your service on Fiverr and Upwork. Look at how many gigs or jobs there are, their prices and their reviews. Some competition is good: it shows people are buying.",
              ur: "Shuru karne se pehle apni service Fiverr aur Upwork par search karein. Dekhein kitni gigs ya jobs hain, un ki prices aur reviews kya hain. Thora competition achha hai: is ka matlab hai log khareed rahe hain.",
            },
          ],
          example: {
            title: { en: "Hira from Peshawar", ur: "Peshawar ki Hira" },
            body: {
              en: "Hira writes well in English. Instead of 'content writing', she offers 'product descriptions for Pakistani fashion stores on Daraz and Shopify'. Fewer sellers offer exactly that, and stores searching for it find her quickly.",
              ur: "Hira achhi English likhti hai. 'Content writing' ki jagah woh 'Daraz aur Shopify par Pakistani fashion stores ke liye product descriptions' offer karti hai. Bilkul yahi kaam kam log offer karte hain, aur dhoondne wale stores usay jaldi paa lete hain.",
            },
          },
          takeaways: [
            { en: "Sell a result, not a skill.", ur: "Skill nahi, result bechein." },
            { en: "A narrow niche helps new freelancers stand out.", ur: "Tang niche naye freelancers ko numayan karta hai." },
            { en: "Check demand and prices before you start.", ur: "Shuru karne se pehle demand aur prices check karein." },
          ],
          exercises: [
            {
              slug: "fl-1-2-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Which of these is a clear service, not just a skill?", ur: "In mein se kaun si wazeh service hai, sirf skill nahi?" },
              options: [
                { id: "a", text: { en: "I know Photoshop", ur: "Mujhe Photoshop aata hai" } },
                { id: "b", text: { en: "I am good at English", ur: "Meri English achhi hai" } },
                { id: "c", text: { en: "I remove backgrounds from 20 product photos in 24 hours", ur: "Main 24 ghante mein 20 product photos ka background hatata hoon" } },
                { id: "d", text: { en: "I like social media", ur: "Mujhe social media pasand hai" } },
              ],
              correctAnswer: "c",
              explanation: { en: "It says what the client gets, how much and how fast.", ur: "Is mein likha hai client ko kya, kitna aur kitni jaldi milega." },
            },
            {
              slug: "fl-1-2-q2",
              type: "scenario",
              checkType: "choice",
              difficulty: 2,
              scenario: {
                en: "Usman knows Excel and wants to start freelancing. He finds thousands of 'Excel expert' gigs but only a few for 'stock sheets for small pharmacies'.",
                ur: "Usman ko Excel aata hai aur woh freelancing shuru karna chahta hai. Usay hazaron 'Excel expert' gigs milti hain lekin 'chhoti pharmacies ke liye stock sheets' ki sirf chand.",
              },
              question: { en: "What is the smartest first step for Usman?", ur: "Usman ke liye sab se samajhdari wala pehla qadam kya hai?" },
              options: [
                { id: "a", text: { en: "Offer 'Excel expert, any work' at the lowest price", ur: "Sab se kam price par 'Excel expert, har kaam' offer kare" } },
                { id: "b", text: { en: "Offer stock sheets for small pharmacies and show one sample", ur: "Chhoti pharmacies ke liye stock sheets offer kare aur ek sample dikhaye" } },
                { id: "c", text: { en: "Wait until he knows every Excel feature", ur: "Har Excel feature seekhne tak intezar kare" } },
              ],
              correctAnswer: "b",
              explanation: { en: "A narrow niche with a sample makes him easy to find and easy to trust.", ur: "Sample ke saath tang niche usay dhoondna aur us par bharosa karna aasaan banata hai." },
            },
            {
              slug: "fl-1-2-q3",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "If many gigs already exist for a service, it means nobody buys it and you should avoid it.", ur: "Agar kisi service ki bohat gigs pehle se hain, to iska matlab koi nahi khareedta aur aap ko bachna chahiye." },
              options: TF,
              correctAnswer: "false",
              explanation: { en: "Competition usually means there is demand. Stand out with a niche instead of running away.", ur: "Competition ka matlab aam tor par demand hota hai. Bhaagne ki jagah niche ke zariye numayan hon." },
            },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------ Module 2
    {
      slug: "fl-profile-and-gig",
      title: { en: "Your profile and gig", ur: "Aap ki profile aur gig" },
      description: {
        en: "Write a gig and a profile that make clients trust you, and set a sensible first price.",
        ur: "Aisi gig aur profile likhein jis par clients bharosa karein, aur pehli munasib price rakhein.",
      },
      contentLevel: "full",
      lessons: [
        {
          slug: "gig-title-description",
          title: { en: "Writing a gig title and description", ur: "Gig ka title aur description likhna" },
          minutes: 6,
          objectives: [
            { en: "Write a gig title that says exactly what you do", ur: "Aisa gig title likhein jo saaf bataye aap kya karte hain" },
            { en: "Write a description that answers the buyer's questions", ur: "Aisi description likhein jo buyer ke sawalon ka jawab de" },
            { en: "Use words buyers actually search for", ur: "Woh alfaaz use karein jo buyers search karte hain" },
          ],
          explanation: [
            {
              en: "Fiverr gig titles start with 'I will'. A good title names the exact service and who it is for: 'I will design 10 Instagram posts for your clothing brand' beats 'I will do graphic design'.",
              ur: "Fiverr gig titles 'I will' se shuru hote hain. Achha title exact service aur kis ke liye hai batata hai: 'I will design 10 Instagram posts for your clothing brand' behtar hai 'I will do graphic design' se.",
            },
            {
              en: "The description answers what a buyer wonders: What exactly do I get? How fast? How many revisions? Why you? Keep it short, in simple English, with a clear list of what is included.",
              ur: "Description woh sawal hal karti hai jo buyer sochta hai: mujhe exactly kya milega? Kitni jaldi? Kitni revisions? Aap hi kyun? Mukhtasar rakhein, aasaan English mein, aur kya shamil hai us ki wazeh list ke saath.",
            },
            {
              en: "Use the words buyers type into search, such as 'Instagram posts', 'Canva' or 'Excel dashboard', in the title and the first lines of the description.",
              ur: "Woh alfaaz jo buyers search mein likhte hain, jaise 'Instagram posts', 'Canva' ya 'Excel dashboard', title aur description ki pehli lines mein use karein.",
            },
          ],
          example: {
            title: { en: "Before and after", ur: "Pehle aur baad" },
            body: {
              en: "Before: 'I will do data entry work.' After: 'I will clean and organise your Excel sales data in 24 hours.' Description: 'Send me your messy sheet. You get a clean, sorted file with totals for each month, delivered in 24 hours, with 2 free revisions. I am a business student who uses Excel every day.'",
              ur: "Pehle: 'I will do data entry work.' Baad: 'I will clean and organise your Excel sales data in 24 hours.' Description: 'Mujhe apni bikhri hui sheet bhejein. Aap ko har mahine ke totals ke saath saaf, sorted file 24 ghante mein milegi, 2 free revisions ke saath. Main business student hoon jo roz Excel use karta hai.'",
            },
          },
          takeaways: [
            { en: "Title: 'I will' + exact service + who it is for.", ur: "Title: 'I will' + exact service + kis ke liye." },
            { en: "Description: what they get, how fast, revisions, why you.", ur: "Description: kya milega, kitni jaldi, revisions, aap kyun." },
            { en: "Use the words buyers search for.", ur: "Woh alfaaz use karein jo buyers search karte hain." },
          ],
          exercises: [
            {
              slug: "fl-2-1-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Which Fiverr gig title is strongest?", ur: "Kaun sa Fiverr gig title sab se mazboot hai?" },
              options: [
                { id: "a", text: { en: "I will do any design work", ur: "I will do any design work" } },
                { id: "b", text: { en: "I will design a modern logo for your home bakery", ur: "I will design a modern logo for your home bakery" } },
                { id: "c", text: { en: "Best designer cheap price", ur: "Best designer cheap price" } },
              ],
              correctAnswer: "b",
              explanation: { en: "It starts with 'I will', names the exact service and the type of client.", ur: "Yeh 'I will' se shuru hota hai, exact service aur client ki qisam batata hai." },
            },
            {
              slug: "fl-2-1-q2",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "A gig description should say how many revisions the buyer gets.", ur: "Gig description mein likha hona chahiye ke buyer ko kitni revisions milengi." },
              options: TF,
              correctAnswer: "true",
              explanation: { en: "Buyers want to know what is included. Clear revisions prevent arguments later.", ur: "Buyers janna chahte hain kya shamil hai. Wazeh revisions baad ke jhagron se bachati hain." },
            },
            {
              slug: "f1",
              type: "short",
              checkType: "rubric",
              difficulty: 2,
              question: {
                en: "Write a Fiverr gig title and a 2 to 3 sentence description for a gig that designs Instagram posts for small clothing brands in Pakistan.",
                ur: "Pakistan ke chhote clothing brands ke liye Instagram posts design karne wali gig ka Fiverr title aur 2 se 3 jumlon ki description likhein.",
              },
              placeholder: { en: "Title: I will ... Description: ...", ur: "Title: I will ... Description: ..." },
              correctAnswer: "A title starting with 'I will' that names the service and client, and a description with what is included, delivery time or revisions, and why the buyer should trust you.",
              criteria: {
                minWords: 15,
                points: [
                  { any: ["i will"], label: { en: "a title that starts with 'I will'", ur: "'I will' se shuru hone wala title" }, fix: { en: "Start the title with 'I will', e.g. 'I will design 10 Instagram posts for your clothing brand'.", ur: "Title 'I will' se shuru karein, jaise 'I will design 10 Instagram posts for your clothing brand'." } },
                  { any: ["post", "instagram", "design"], label: { en: "the exact service", ur: "exact service" }, fix: { en: "Say exactly what you make, e.g. Instagram posts.", ur: "Saaf likhein ke aap kya banate hain, jaise Instagram posts." } },
                  { any: ["day", "hour", "revision", "deliver", "24", "48"], label: { en: "delivery time or revisions", ur: "delivery ka waqt ya revisions" }, fix: { en: "Add how fast you deliver and how many revisions are included.", ur: "Likhein kitni jaldi deliver karenge aur kitni revisions shamil hain." } },
                  { any: ["i am", "i have", "experience", "student", "portfolio", "worked", "clients"], label: { en: "why the buyer should trust you", ur: "buyer aap par kyun bharosa kare" }, fix: { en: "Add one line about you, e.g. your experience or a sample.", ur: "Apne baare mein ek line likhein, jaise experience ya sample." } },
                ],
                followUp: { en: "Can you write both a title starting with 'I will' and a short description?", ur: "Kya aap 'I will' se shuru hone wala title aur mukhtasar description dono likh sakte hain?" },
              },
              explanation: {
                en: "Example: 'I will design 10 Instagram posts for your clothing brand.' 'You get 10 on-brand posts in Canva, ready to upload, in 3 days with 2 revisions. I have designed posts for 5 small Lahore boutiques.'",
                ur: "Misal: 'I will design 10 Instagram posts for your clothing brand.' 'Aap ko 3 din mein 10 brand ke mutabiq posts Canva mein, upload ke liye tayyar, 2 revisions ke saath milengi. Main Lahore ke 5 chhote boutiques ke liye posts bana chuka hoon.'",
              },
            },
          ],
        },
        {
          slug: "profile-bio",
          title: { en: "A profile bio that builds trust", ur: "Bharosa banane wali profile bio" },
          minutes: 5,
          objectives: [
            { en: "Write a bio that says who you help and how", ur: "Aisi bio likhein jo bataye aap kis ki aur kaise madad karte hain" },
            { en: "Add proof even as a beginner", ur: "Beginner ho kar bhi saboot shamil karein" },
            { en: "End with a clear next step for the client", ur: "Client ke liye wazeh agla qadam likh kar khatam karein" },
          ],
          explanation: [
            {
              en: "Your profile bio is read in seconds. Start with who you help and the result you give, not your life story: 'I help small online stores get more orders with clean product photos.'",
              ur: "Aap ki profile bio chand second mein parhi jati hai. Apni zindagi ki kahani nahi, balke kis ki madad karte hain aur kya nateeja dete hain is se shuru karein: 'Main chhote online stores ko saaf product photos se zyada orders lene mein madad karta hoon.'",
            },
            {
              en: "Then list your main services and add proof. If you have no clients yet, use samples you made, a university project, or a result you got for a family business.",
              ur: "Phir apni main services aur saboot likhein. Agar abhi clients nahi, to apne banaye samples, university project, ya family business ke liye hasil kiya nateeja use karein.",
            },
            {
              en: "End with a call to action, such as 'Message me with your store link and I will suggest three quick improvements.' Keep the tone friendly and professional, and check spelling.",
              ur: "Call to action par khatam karein, jaise 'Apne store ka link bhejein, main teen fori behtariyan bataunga.' Lehja dostana aur professional rakhein, aur spelling check karein.",
            },
          ],
          example: {
            title: { en: "A student's Upwork bio", ur: "Ek student ki Upwork bio" },
            body: {
              en: "'I help small Pakistani brands grow on Instagram. I plan monthly content, design posts in Canva and write captions in English and Urdu. For my uncle's shoe shop in Sialkot, my reels plan brought 300 new followers in a month. Send me your page link and I will share a free 3-post idea.'",
              ur: "'Main chhote Pakistani brands ko Instagram par barhne mein madad karti hoon. Main mahine ka content plan karti hoon, Canva mein posts design karti hoon aur English aur Urdu mein captions likhti hoon. Sialkot mein apne chacha ki joote ki dukaan ke liye mere reels plan se ek mahine mein 300 naye followers aaye. Apna page link bhejein, main muft 3-post idea share karungi.'",
            },
          },
          takeaways: [
            { en: "Open with who you help and the result.", ur: "Kis ki madad aur kya nateeja, is se shuru karein." },
            { en: "Show proof: samples, projects or results.", ur: "Saboot dikhayein: samples, projects ya results." },
            { en: "End with a clear call to action.", ur: "Wazeh call to action par khatam karein." },
          ],
          exercises: [
            {
              slug: "fl-2-2-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "What is the best first sentence for a freelancer's bio?", ur: "Freelancer ki bio ka behtareen pehla jumla kaun sa hai?" },
              options: [
                { id: "a", text: { en: "I was born in 2004 in Faisalabad.", ur: "I was born in 2004 in Faisalabad." } },
                { id: "b", text: { en: "I help small restaurants get more orders with mouth-watering food photos.", ur: "I help small restaurants get more orders with mouth-watering food photos." } },
                { id: "c", text: { en: "I am hardworking and honest.", ur: "I am hardworking and honest." } },
              ],
              correctAnswer: "b",
              explanation: { en: "It says who you help and what result they get.", ur: "Is mein likha hai aap kis ki madad karte hain aur unhein kya nateeja milta hai." },
            },
            {
              slug: "fl-2-2-q2",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "If you have no clients yet, you cannot show any proof in your profile.", ur: "Agar abhi clients nahi, to aap profile mein koi saboot nahi dikha sakte." },
              options: TF,
              correctAnswer: "false",
              explanation: { en: "Samples, class projects and work for a family business all count as proof.", ur: "Samples, class projects aur family business ka kaam sab saboot ke tor par chalte hain." },
            },
            {
              slug: "f2",
              type: "short",
              checkType: "rubric",
              difficulty: 2,
              question: {
                en: "Write a short Upwork profile bio (3 to 4 sentences) for a student in Lahore who offers social media management to small businesses.",
                ur: "Lahore ke ek student ke liye mukhtasar Upwork profile bio (3 se 4 jumle) likhein jo chhote businesses ko social media management offer karta hai.",
              },
              placeholder: { en: "I help ...", ur: "I help ..." },
              correctAnswer: "A bio that says who you help and the result, lists services, gives proof, and ends with a call to action.",
              criteria: {
                minWords: 25,
                points: [
                  { any: ["i help", "small business", "brands", "shops", "businesses"], label: { en: "who you help", ur: "aap kis ki madad karte hain" }, fix: { en: "Open with who you help, e.g. 'I help small Lahore shops ...'.", ur: "Shuru mein likhein kis ki madad karte hain, jaise 'I help small Lahore shops ...'." } },
                  { any: ["post", "content", "caption", "reel", "plan", "design", "manage"], label: { en: "your services", ur: "aap ki services" }, fix: { en: "List what you do, e.g. plan content, design posts, write captions.", ur: "Likhein aap kya karte hain, jaise content plan, posts design, captions." } },
                  { any: ["followers", "orders", "%", "grew", "result", "project", "sample", "portfolio", "for my"], label: { en: "proof", ur: "saboot" }, fix: { en: "Add proof, such as a result or a sample project.", ur: "Saboot shamil karein, jaise koi nateeja ya sample project." } },
                  { any: ["message", "contact", "send me", "reach out", "let's", "invite"], label: { en: "a call to action", ur: "call to action" }, fix: { en: "End with a next step, e.g. 'Message me with your page link.'", ur: "Agla qadam likh kar khatam karein, jaise 'Apna page link bhejein.'" } },
                ],
                followUp: { en: "Can you write 3 to 4 full sentences about who you help, what you do and your proof?", ur: "Kya aap 3 se 4 poore jumle likh sakte hain ke kis ki madad, kya kaam aur kya saboot hai?" },
              },
              explanation: {
                en: "Example: 'I help small Lahore businesses get more customers from Instagram. I plan monthly content, design posts in Canva and write captions in English and Urdu. For a family bakery, my plan brought 40% more WhatsApp orders in two months. Message me your page link for a free content idea.'",
                ur: "Misal: 'I help small Lahore businesses get more customers from Instagram. I plan monthly content, design posts in Canva and write captions in English and Urdu. For a family bakery, my plan brought 40% more WhatsApp orders in two months. Message me your page link for a free content idea.'",
              },
            },
          ],
        },
        {
          slug: "pricing-first-gig",
          title: { en: "Pricing your first gig", ur: "Pehli gig ki price rakhna" },
          minutes: 5,
          objectives: [
            { en: "Set a starting price using the market and your time", ur: "Market aur apne waqt se shuruati price rakh saken" },
            { en: "Use packages to offer more value", ur: "Zyada value ke liye packages use kar saken" },
            { en: "Know when to raise your price", ur: "Jaan saken ke price kab barhani hai" },
          ],
          explanation: [
            {
              en: "Look at what similar sellers charge, then start a little below the middle while you have no reviews. Do not start at the lowest price: very cheap work looks low quality and is hard to raise later.",
              ur: "Dekhein milte julte sellers kitna lete hain, phir reviews na hone tak darmiyan se thora neeche shuru karein. Sab se kam price par shuru na karein: bohat sasta kaam kam quality lagta hai aur baad mein barhana mushkil hota hai.",
            },
            {
              en: "Check your time. If a gig takes 3 hours and pays $12 after fees, you earn $4 an hour. Make sure that is worth it for you.",
              ur: "Apna waqt check karein. Agar gig mein 3 ghante lagte hain aur fees ke baad $12 milte hain, to aap $4 ghanta kamate hain. Yaqeeni banayein ke yeh aap ke liye munasib hai.",
            },
            {
              en: "Fiverr lets you offer three packages: Basic, Standard and Premium. Each one adds more, such as more posts, faster delivery or source files. After 5 to 10 good reviews, raise your prices step by step.",
              ur: "Fiverr teen packages dene deta hai: Basic, Standard aur Premium. Har ek mein zyada cheezein hoti hain, jaise zyada posts, tez delivery ya source files. 5 se 10 achhe reviews ke baad qadam ba qadam price barhayein.",
            },
          ],
          example: {
            title: { en: "Three packages", ur: "Teen packages" },
            body: {
              en: "Basic $10: 3 Instagram posts in 3 days. Standard $25: 8 posts and captions in 4 days. Premium $45: 15 posts, captions and Canva source files in 5 days. Most buyers pick the middle one.",
              ur: "Basic $10: 3 din mein 3 Instagram posts. Standard $25: 4 din mein 8 posts aur captions. Premium $45: 5 din mein 15 posts, captions aur Canva source files. Zyada tar buyers darmiyan wala chunte hain.",
            },
          },
          takeaways: [
            { en: "Start a little below the market middle, not at the bottom.", ur: "Market ke darmiyan se thora neeche shuru karein, bilkul neeche nahi." },
            { en: "Work out what you earn per hour after fees.", ur: "Fees ke baad ghante ki kamai ka hisaab lagayein." },
            { en: "Raise prices after good reviews.", ur: "Achhe reviews ke baad price barhayein." },
          ],
          exercises: [
            {
              slug: "fl-2-3-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 2,
              question: { en: "A gig pays you $16 after fees and takes 4 hours. What do you earn per hour?", ur: "Ek gig fees ke baad $16 deti hai aur 4 ghante leti hai. Aap ghante ka kitna kamate hain?" },
              options: [
                { id: "a", text: { en: "$4", ur: "$4" } },
                { id: "b", text: { en: "$16", ur: "$16" } },
                { id: "c", text: { en: "$64", ur: "$64" } },
                { id: "d", text: { en: "$2", ur: "$2" } },
              ],
              correctAnswer: "a",
              explanation: { en: "$16 divided by 4 hours is $4 an hour.", ur: "$16 ko 4 ghanton se taqseem karein to $4 ghanta banta hai." },
            },
            {
              slug: "fl-2-3-q2",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "The best way to get your first order is always to charge the lowest price on Fiverr.", ur: "Pehla order lene ka behtareen tareeqa hamesha Fiverr par sab se kam price lena hai." },
              options: TF,
              correctAnswer: "false",
              explanation: { en: "Very low prices look low quality. A clear niche, samples and a fair price work better.", ur: "Bohat kam price kam quality lagti hai. Wazeh niche, samples aur munasib price behtar kaam karti hai." },
            },
            {
              slug: "fl-2-3-q3",
              type: "scenario",
              checkType: "choice",
              difficulty: 2,
              scenario: {
                en: "Ayesha's logo gig has 12 five-star reviews and she is getting more orders than she can finish on time.",
                ur: "Ayesha ki logo gig ke 12 five-star reviews hain aur usay itne orders mil rahe hain jitne woh waqt par mukammal nahi kar pati.",
              },
              question: { en: "What should she do?", ur: "Usay kya karna chahiye?" },
              options: [
                { id: "a", text: { en: "Lower her price to get even more orders", ur: "Mazeed orders ke liye price kam kare" } },
                { id: "b", text: { en: "Raise her price a little and keep her delivery promise", ur: "Price thori barhaye aur delivery ka waada poora rakhe" } },
                { id: "c", text: { en: "Accept every order and deliver late", ur: "Har order le aur der se deliver kare" } },
              ],
              correctAnswer: "b",
              explanation: { en: "Good reviews and too much demand are a sign to raise prices step by step.", ur: "Achhe reviews aur zyada demand is baat ka ishara hain ke qadam ba qadam price barhayein." },
            },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------ Module 3
    {
      slug: "fl-winning-clients",
      title: { en: "Winning and keeping clients", ur: "Clients jeetna aur sambhalna" },
      description: {
        en: "Write proposals that get replies and handle messages and revisions like a professional.",
        ur: "Aise proposals likhein jin ka jawab aaye aur messages aur revisions professional tareeqay se sambhalein.",
      },
      contentLevel: "full",
      lessons: [
        {
          slug: "writing-proposals",
          title: { en: "Writing a proposal that gets a reply", ur: "Jawab dilane wala proposal likhna" },
          minutes: 6,
          objectives: [
            { en: "Open a proposal with the client's need, not yourself", ur: "Proposal apne baare mein nahi, client ki zaroorat se shuru karein" },
            { en: "Explain your plan and show relevant proof", ur: "Apna plan samjhayein aur mutalliqa saboot dikhayein" },
            { en: "End with a timeline and a question", ur: "Timeline aur ek sawal par khatam karein" },
          ],
          explanation: [
            {
              en: "Clients get dozens of proposals that start with 'Dear Sir, I am an expert...'. Stand out by repeating their need in your first line: 'You need 12 Instagram posts for your Karachi clothing brand this month.'",
              ur: "Clients ko darjanon proposals milte hain jo 'Dear Sir, I am an expert...' se shuru hote hain. Pehli line mein un ki zaroorat dohra kar numayan hon: 'You need 12 Instagram posts for your Karachi clothing brand this month.'",
            },
            {
              en: "Then say how you will do it in two or three steps, and share one relevant sample or result. Relevant means close to their job: food photos for a restaurant, not a wedding album.",
              ur: "Phir do teen qadmon mein batayein aap kaise karenge, aur ek mutalliqa sample ya nateeja share karein. Mutalliqa ka matlab un ke kaam ke qareeb: restaurant ke liye khane ki photos, shaadi ka album nahi.",
            },
            {
              en: "Finish with a timeline or price and a simple question that invites a reply, such as 'Do you have brand colours I should use?' Keep it to 80-150 words. Never copy and paste the same proposal to every job.",
              ur: "Timeline ya price aur ek aasaan sawal par khatam karein jo jawab ki dawat de, jaise 'Kya aap ke brand colours hain jo main use karoon?' 80-150 alfaaz tak rakhein. Har job par ek hi proposal copy paste na karein.",
            },
          ],
          example: {
            title: { en: "A short proposal", ur: "Ek mukhtasar proposal" },
            body: {
              en: "'Hi Sara, you need a simple Excel sheet to track stock at your two pharmacies. I would 1) list your products with reorder levels, 2) add a monthly sales tab, 3) highlight items running low. Here is a stock sheet I made for a shop in Gujranwala. I can deliver in 3 days for $40. How many products do you sell?'",
              ur: "'Hi Sara, aap ko apni do pharmacies ka stock track karne ke liye simple Excel sheet chahiye. Main 1) reorder levels ke saath products list karunga, 2) mahana sales tab banaunga, 3) kam hote items highlight karunga. Yeh Gujranwala ki ek dukaan ke liye banai stock sheet hai. Main 3 din mein $40 mein deliver kar sakta hoon. Aap kitne products bechti hain?'",
            },
          },
          takeaways: [
            { en: "First line: the client's need.", ur: "Pehli line: client ki zaroorat." },
            { en: "Middle: your plan and one relevant proof.", ur: "Darmiyan: aap ka plan aur ek mutalliqa saboot." },
            { en: "End: timeline or price, and a question.", ur: "Aakhir: timeline ya price, aur ek sawal." },
          ],
          exercises: [
            {
              slug: "fl-3-1-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Which opening line is best for an Upwork proposal?", ur: "Upwork proposal ke liye behtareen pehli line kaun si hai?" },
              options: [
                { id: "a", text: { en: "Dear Sir, I am an expert in all kinds of work.", ur: "Dear Sir, I am an expert in all kinds of work." } },
                { id: "b", text: { en: "You need a menu designed for your new Islamabad cafe before its opening.", ur: "You need a menu designed for your new Islamabad cafe before its opening." } },
                { id: "c", text: { en: "Please hire me, I really need this job.", ur: "Please hire me, I really need this job." } },
              ],
              correctAnswer: "b",
              explanation: { en: "It shows you read the job and understand the client's need.", ur: "Is se pata chalta hai aap ne job parhi aur client ki zaroorat samjhi." },
            },
            {
              slug: "fl-3-1-q2",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Sending the same copied proposal to every job saves time and works just as well.", ur: "Har job par ek hi copy kiya hua proposal bhejna waqt bachata hai aur utna hi achha kaam karta hai." },
              options: TF,
              correctAnswer: "false",
              explanation: { en: "Clients spot copied proposals quickly. A short, tailored one wins more replies.", ur: "Clients copy kiye proposals jaldi pehchaan lete hain. Mukhtasar, khaas proposal zyada jawab jeetta hai." },
            },
            {
              slug: "f3",
              type: "short",
              checkType: "rubric",
              difficulty: 3,
              question: {
                en: "A client on Upwork posted: 'Need someone to design 12 Instagram posts for my Karachi clothing brand this month.' Write a short proposal (4 to 6 sentences) to win this job.",
                ur: "Upwork par ek client ne post kiya: 'Is mahine meri Karachi clothing brand ke liye 12 Instagram posts design karne wala chahiye.' Yeh job jeetne ke liye mukhtasar proposal (4 se 6 jumle) likhein.",
              },
              placeholder: { en: "Hi, you need ...", ur: "Hi, you need ..." },
              correctAnswer: "A proposal that opens with the client's need, explains a plan, shows relevant proof, gives a timeline or price, and ends with a question.",
              criteria: {
                minWords: 30,
                points: [
                  { any: ["you need", "your brand", "12 ", "twelve", "clothing", "karachi"], label: { en: "the client's need", ur: "client ki zaroorat" }, fix: { en: "Open with their need, e.g. 'You need 12 posts for your Karachi clothing brand.'", ur: "Un ki zaroorat se shuru karein, jaise 'You need 12 posts for your Karachi clothing brand.'" } },
                  { any: ["i will", "i would", "plan", "first", "then", "step"], label: { en: "your plan", ur: "aap ka plan" }, fix: { en: "Explain how you will do it in 2 or 3 steps.", ur: "2 ya 3 qadmon mein batayein aap kaise karenge." } },
                  { any: ["sample", "portfolio", "example", "worked", "made", "designed", "attached", "link"], label: { en: "relevant proof", ur: "mutalliqa saboot" }, fix: { en: "Mention a sample or similar work you have done.", ur: "Koi sample ya milta julta kaam batayein jo aap ne kiya ho." } },
                  { any: ["day", "week", "deliver", "$", "price", "pkr", "rs"], label: { en: "a timeline or price", ur: "timeline ya price" }, fix: { en: "Add when you can deliver or your price.", ur: "Likhein kab deliver karenge ya kitni price hai." } },
                  { any: ["?"], label: { en: "a question for the client", ur: "client ke liye sawal" }, fix: { en: "End with a question, e.g. 'Do you have brand colours?'", ur: "Sawal par khatam karein, jaise 'Kya aap ke brand colours hain?'" } },
                ],
                followUp: { en: "Can you write the full proposal in 4 to 6 sentences, starting with the client's need?", ur: "Kya aap client ki zaroorat se shuru kar ke poora proposal 4 se 6 jumlon mein likh sakte hain?" },
              },
              explanation: {
                en: "Example: 'Hi, you need 12 Instagram posts for your Karachi clothing brand this month. I will plan the 12 posts around your new arrivals, design them in Canva in your brand colours, and send them in two batches for feedback. Here are posts I made for a Lahore boutique. I can deliver all 12 in 10 days for $60. Do you have brand colours or a logo I should use?'",
                ur: "Misal: 'Hi, you need 12 Instagram posts for your Karachi clothing brand this month. I will plan the 12 posts around your new arrivals, design them in Canva in your brand colours, and send them in two batches for feedback. Here are posts I made for a Lahore boutique. I can deliver all 12 in 10 days for $60. Do you have brand colours or a logo I should use?'",
              },
            },
          ],
        },
        {
          slug: "client-communication",
          title: { en: "Talking to clients and handling revisions", ur: "Clients se baat aur revisions sambhalna" },
          minutes: 5,
          objectives: [
            { en: "Reply fast and clearly", ur: "Jaldi aur wazeh jawab dena" },
            { en: "Agree the details before starting", ur: "Kaam shuru karne se pehle tafseel tay karna" },
            { en: "Handle revision requests politely", ur: "Revision requests ko khush akhlaqi se sambhalna" },
          ],
          explanation: [
            {
              en: "Reply within a few hours, even if only to say 'Thanks, I will send the first draft tomorrow.' Fast, polite replies lead to good reviews.",
              ur: "Chand ghanton mein jawab dein, chahe sirf itna ho 'Shukriya, main kal pehla draft bhejunga.' Tez aur khush akhlaq jawab achhe reviews laate hain.",
            },
            {
              en: "Before you start, confirm what is included, the deadline and the number of revisions in writing on the platform. Keep all talk and payment on the platform, so you are protected if there is a problem.",
              ur: "Shuru karne se pehle kya shamil hai, deadline aur revisions ki tadaad platform par likh kar confirm karein. Saari baat cheet aur payment platform par rakhein, taake masla hone par aap mehfooz rahein.",
            },
            {
              en: "When a client asks for changes, thank them, repeat the change to check you understood, and give a time. If they ask for something outside the deal, politely offer it as an extra.",
              ur: "Jab client tabdeeli maange, shukriya ada karein, tabdeeli dohra kar check karein ke samajh aaya, aur waqt batayein. Agar woh deal se bahar kuch maangein, to khush akhlaqi se extra ke tor par offer karein.",
            },
          ],
          example: {
            title: { en: "A polite revision reply", ur: "Revision ka khush akhlaq jawab" },
            body: {
              en: "'Thanks for the feedback! So you would like the logo in green instead of blue and the text a bit bigger. I will send the updated version by 6 pm today. A new font family was not in our package, but I can add it as an extra for $5 if you like.'",
              ur: "'Feedback ka shukriya! Yani aap logo blue ki jagah green aur text thora bara chahte hain. Main updated version aaj sham 6 baje tak bhej dunga. Naya font family hamare package mein nahi tha, lekin agar chahein to $5 mein extra ke tor par shamil kar sakta hoon.'",
            },
          },
          takeaways: [
            { en: "Reply within a few hours.", ur: "Chand ghanton mein jawab dein." },
            { en: "Agree scope, deadline and revisions in writing on the platform.", ur: "Scope, deadline aur revisions platform par likh kar tay karein." },
            { en: "Repeat the change, give a time, offer extras politely.", ur: "Tabdeeli dohrayein, waqt batayein, extras khush akhlaqi se offer karein." },
          ],
          exercises: [
            {
              slug: "fl-3-2-q1",
              type: "scenario",
              checkType: "choice",
              difficulty: 2,
              scenario: {
                en: "A client messages: 'Can we talk on WhatsApp and I will pay you directly? It is cheaper for both of us.'",
                ur: "Client message karta hai: 'Kya hum WhatsApp par baat karein aur main aap ko seedha payment karoon? Dono ke liye sasta hai.'",
              },
              question: { en: "What is the safest reply?", ur: "Sab se mehfooz jawab kya hai?" },
              options: [
                { id: "a", text: { en: "Sure, send me your number", ur: "Zaroor, apna number bhejein" } },
                { id: "b", text: { en: "Politely say you keep work and payment on the platform", ur: "Khush akhlaqi se kahein ke aap kaam aur payment platform par hi rakhte hain" } },
                { id: "c", text: { en: "Ignore the client", ur: "Client ko nazar andaaz karein" } },
              ],
              correctAnswer: "b",
              explanation: { en: "Staying on the platform protects your payment and your account. Many platforms ban taking work off-site.", ur: "Platform par rehna aap ki payment aur account ko mehfooz rakhta hai. Kai platforms bahar kaam le jane par pabandi lagate hain." },
            },
            {
              slug: "fl-3-2-q2",
              type: "mcq",
              checkType: "choice",
              difficulty: 2,
              question: { en: "A client asks for a change that was not in your package. What should you do?", ur: "Client aisi tabdeeli maangta hai jo aap ke package mein nahi thi. Aap ko kya karna chahiye?" },
              options: [
                { id: "a", text: { en: "Refuse rudely", ur: "Bad tameezi se inkaar karein" } },
                { id: "b", text: { en: "Do it for free every time, even if it takes days", ur: "Har baar muft kar dein, chahe din lag jayein" } },
                { id: "c", text: { en: "Thank them and politely offer it as a paid extra", ur: "Shukriya ada karein aur khush akhlaqi se paid extra ke tor par offer karein" } },
              ],
              correctAnswer: "c",
              explanation: { en: "You stay friendly and protect your time.", ur: "Aap dostana bhi rehte hain aur apna waqt bhi bachate hain." },
            },
            {
              slug: "fl-3-2-q3",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "It is a good idea to confirm the deadline and number of revisions before starting work.", ur: "Kaam shuru karne se pehle deadline aur revisions ki tadaad confirm karna achha khayal hai." },
              options: TF,
              correctAnswer: "true",
              explanation: { en: "Clear terms in writing prevent misunderstandings later.", ur: "Likhi hui wazeh sharait baad ki ghalat fehmiyon se bachati hain." },
            },
          ],
        },
      ],
    },
  ],
};
