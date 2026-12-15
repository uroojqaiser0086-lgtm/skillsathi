import type { CourseDef } from "../types";

// Canva for Small Businesses.
// Exercises c1, c2, c3 are marked by the n8n workflow. Their question text must
// match the rubric inside n8n. If you change a question here, change n8n too.
// Designs are visual, so the AI marks the written plan (brief, flyer text, brand kit).

const TF = [
  { id: "true", text: { en: "True", ur: "Sahi" } },
  { id: "false", text: { en: "False", ur: "Ghalat" } },
];

export const canvaCourse: CourseDef = {
  slug: "canva-small-business",
  name: { en: "Canva for Small Businesses", ur: "Chhote Businesses ke liye Canva" },
  description: {
    en: "Make clean Instagram posts, flyers and a simple brand look for a local shop, and plan every design before you start.",
    ur: "Ek local dukaan ke liye saaf Instagram posts, flyers aur simple brand look banayein, aur har design shuru karne se pehle plan karein.",
  },
  skillCategory: "Design",
  difficulty: "beginner",
  status: "published",
  icon: "palette",
  modules: [
    // ------------------------------------------------------------------ Module 1
    {
      slug: "cv-design-basics",
      title: { en: "Design basics", ur: "Design ki bunyaad" },
      description: {
        en: "Find your way around Canva and learn the few rules that make any design look clean.",
        ur: "Canva mein raasta samjhein aur woh chand usool seekhein jo har design ko saaf dikhate hain.",
      },
      contentLevel: "full",
      lessons: [
        {
          slug: "canva-tour",
          title: { en: "Getting around Canva", ur: "Canva mein raasta samajhna" },
          minutes: 5,
          objectives: [
            { en: "Start a design at the right size", ur: "Sahi size par design shuru kar saken" },
            { en: "Use a template as a starting point", ur: "Template ko shuruaat ke tor par use kar saken" },
            { en: "Know the main panels: templates, elements, text, uploads", ur: "Main panels jaan saken: templates, elements, text, uploads" },
          ],
          explanation: [
            {
              en: "Always choose the size first. Common sizes: Instagram square post 1080 x 1080 px, Instagram portrait post 1080 x 1350 px, Story or Reel cover 1080 x 1920 px, and A4 for printed flyers.",
              ur: "Hamesha pehle size chunein. Aam sizes: Instagram square post 1080 x 1080 px, Instagram portrait post 1080 x 1350 px, Story ya Reel cover 1080 x 1920 px, aur printed flyers ke liye A4.",
            },
            {
              en: "Templates save time. Pick one close to what you need, then change the text, colours, photos and fonts to fit the business. Never leave the template's sample text in.",
              ur: "Templates waqt bachate hain. Jo zaroorat ke qareeb ho woh chunein, phir text, colours, photos aur fonts business ke mutabiq badlein. Template ka sample text kabhi na chhorein.",
            },
            {
              en: "The left panel has Templates, Elements (shapes, icons, stickers), Text, and Uploads for your own logo and photos. Use the real product photos of the business whenever you can.",
              ur: "Baayein panel mein Templates, Elements (shapes, icons, stickers), Text, aur apne logo aur photos ke liye Uploads hain. Jab mumkin ho business ki asli product photos use karein.",
            },
          ],
          example: {
            title: { en: "A chai stall in Rawalpindi", ur: "Rawalpindi ka ek chai stall" },
            body: {
              en: "Bilal picks 'Instagram Post (Square)', searches the template 'cafe menu', uploads a photo of his doodh patti, changes the price to Rs 120 and the colours to his stall's orange and brown. It takes 15 minutes.",
              ur: "Bilal 'Instagram Post (Square)' chunta hai, 'cafe menu' template search karta hai, apni doodh patti ki photo upload karta hai, price Rs 120 aur colours apne stall ke orange aur brown kar deta hai. 15 minute lagte hain.",
            },
          },
          takeaways: [
            { en: "Choose the right size before anything else.", ur: "Sab se pehle sahi size chunein." },
            { en: "Templates are a start: change everything to fit the business.", ur: "Templates shuruaat hain: sab kuch business ke mutabiq badlein." },
            { en: "Use the business's own photos and logo.", ur: "Business ki apni photos aur logo use karein." },
          ],
          exercises: [
            {
              slug: "cv-1-1-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Which size is right for an Instagram Story?", ur: "Instagram Story ke liye kaun sa size sahi hai?" },
              options: [
                { id: "a", text: { en: "1080 x 1080 px", ur: "1080 x 1080 px" } },
                { id: "b", text: { en: "1080 x 1920 px", ur: "1080 x 1920 px" } },
                { id: "c", text: { en: "A4", ur: "A4" } },
                { id: "d", text: { en: "1920 x 1080 px", ur: "1920 x 1080 px" } },
              ],
              correctAnswer: "b",
              explanation: { en: "Stories are tall: 1080 wide and 1920 high.", ur: "Stories lambi hoti hain: 1080 chaurai aur 1920 unchai." },
            },
            {
              slug: "cv-1-1-q2",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "It is fine to post a template with its sample text still on it if the design looks nice.", ur: "Agar design achha lage to template ka sample text rehne de kar post karna theek hai." },
              options: TF,
              correctAnswer: "false",
              explanation: { en: "Sample text looks careless and confuses customers. Replace every word.", ur: "Sample text laparwahi lagta hai aur customers ko uljhata hai. Har lafz badlein." },
            },
            {
              slug: "cv-1-1-q3",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Where in Canva do you add your shop's logo file?", ur: "Canva mein apni dukaan ki logo file kahan add karte hain?" },
              options: [
                { id: "a", text: { en: "Uploads", ur: "Uploads" } },
                { id: "b", text: { en: "Text", ur: "Text" } },
                { id: "c", text: { en: "Templates", ur: "Templates" } },
              ],
              correctAnswer: "a",
              explanation: { en: "Uploads is where your own files, like logos and photos, go.", ur: "Uploads mein aap ki apni files, jaise logos aur photos, jaati hain." },
            },
          ],
        },
        {
          slug: "design-principles",
          title: { en: "Four rules for clean designs", ur: "Saaf design ke chaar usool" },
          minutes: 6,
          objectives: [
            { en: "Use hierarchy so the main message is seen first", ur: "Hierarchy use karein taake main paigham pehle nazar aaye" },
            { en: "Keep enough contrast and space", ur: "Kaafi contrast aur khali jagah rakhein" },
            { en: "Limit fonts and colours", ur: "Fonts aur colours mehdood rakhein" },
          ],
          explanation: [
            {
              en: "Hierarchy: the most important line is the biggest and boldest, then the details, then the small print. People should get the message in two seconds while scrolling.",
              ur: "Hierarchy: sab se aham line sab se bari aur bold ho, phir tafseel, phir chhota text. Log scroll karte hue do second mein paigham samajh jayein.",
            },
            {
              en: "Contrast: dark text on a light background, or light on dark. Yellow text on a white background is hard to read. Leave empty space around text so it can breathe.",
              ur: "Contrast: halke background par gehra text, ya gehre par halka. Safed background par peela text parhna mushkil hai. Text ke gird khali jagah chhorein taake woh saans le sake.",
            },
            {
              en: "Alignment and limits: line things up along one edge or the centre. Use at most two fonts (one for headings, one for body) and two or three colours.",
              ur: "Alignment aur hudood: cheezon ko ek kinare ya center par seedh mein rakhein. Zyada se zyada do fonts (ek headings, ek body ke liye) aur do ya teen colours use karein.",
            },
          ],
          example: {
            title: { en: "Fixing a sale post", ur: "Sale post theek karna" },
            body: {
              en: "A boutique's post had six fonts and the word 'SALE' was the same size as the address. After the fix: '50% OFF' huge and bold at the top, 'Eid collection, 10 to 15 March' below, the address small at the bottom, one font family and two brand colours.",
              ur: "Ek boutique ki post mein chhe fonts the aur 'SALE' address jitna hi bara tha. Theek karne ke baad: '50% OFF' upar bohat bara aur bold, neeche 'Eid collection, 10 se 15 March', address neeche chhota, ek font family aur do brand colours.",
            },
          },
          takeaways: [
            { en: "Biggest = most important.", ur: "Sab se bara = sab se aham." },
            { en: "Strong contrast and empty space make text easy to read.", ur: "Mazboot contrast aur khali jagah text ko parhna aasaan banate hain." },
            { en: "Max two fonts and two or three colours.", ur: "Zyada se zyada do fonts aur do ya teen colours." },
          ],
          exercises: [
            {
              slug: "cv-1-2-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "On a sale post, what should be the biggest text?", ur: "Sale post par sab se bara text kya hona chahiye?" },
              options: [
                { id: "a", text: { en: "The shop's address", ur: "Dukaan ka address" } },
                { id: "b", text: { en: "The offer, e.g. '30% OFF'", ur: "Offer, jaise '30% OFF'" } },
                { id: "c", text: { en: "The phone number", ur: "Phone number" } },
              ],
              correctAnswer: "b",
              explanation: { en: "The offer is the main message, so it gets the most attention.", ur: "Offer main paigham hai, is liye usay sab se zyada tawajjo milni chahiye." },
            },
            {
              slug: "cv-1-2-q2",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Using five different fonts makes a design look more professional.", ur: "Paanch mukhtalif fonts use karne se design zyada professional lagta hai." },
              options: TF,
              correctAnswer: "false",
              explanation: { en: "Too many fonts look messy. Stick to one or two.", ur: "Bohat fonts bikhre hue lagte hain. Ek ya do par rahein." },
            },
            {
              slug: "cv-1-2-q3",
              type: "scenario",
              checkType: "choice",
              difficulty: 2,
              scenario: {
                en: "A pharmacy's flyer has light yellow text on a white background, and customers say they cannot read the timings.",
                ur: "Ek pharmacy ke flyer par safed background par halka peela text hai, aur customers kehte hain ke woh timings nahi parh sakte.",
              },
              question: { en: "Which rule was broken?", ur: "Kaun sa usool toota?" },
              options: [
                { id: "a", text: { en: "Contrast", ur: "Contrast" } },
                { id: "b", text: { en: "Alignment", ur: "Alignment" } },
                { id: "c", text: { en: "Size", ur: "Size" } },
              ],
              correctAnswer: "a",
              explanation: { en: "Light text on a light background has weak contrast. Use dark text or a dark background.", ur: "Halke background par halka text kamzor contrast hai. Gehra text ya gehra background use karein." },
            },
          ],
        },
      ],
    },
    // ------------------------------------------------------------------ Module 2
    {
      slug: "cv-real-designs",
      title: { en: "Making real designs", ur: "Asli designs banana" },
      description: {
        en: "Plan and make posts, flyers and a simple brand kit, then export them the right way.",
        ur: "Posts, flyers aur simple brand kit plan kar ke banayein, phir sahi tareeqay se export karein.",
      },
      contentLevel: "full",
      lessons: [
        {
          slug: "instagram-posts",
          title: { en: "Planning an Instagram post", ur: "Instagram post plan karna" },
          minutes: 6,
          objectives: [
            { en: "Write a short design brief before opening Canva", ur: "Canva kholne se pehle mukhtasar design brief likhein" },
            { en: "Choose one goal and one message per post", ur: "Har post ka ek goal aur ek paigham chunein" },
            { en: "Add a clear call to action", ur: "Wazeh call to action shamil karein" },
          ],
          explanation: [
            {
              en: "Good designers plan before they design. A design brief is a few lines that answer: What is the goal? Who is it for? What size? What is the main text? What style and colours? What should people do next?",
              ur: "Achhe designers design se pehle plan karte hain. Design brief chand lines hain jo jawab deti hain: goal kya hai? Kis ke liye? Kaun sa size? Main text kya hai? Kaun sa style aur colours? Log aage kya karein?",
            },
            {
              en: "One post, one message. If you try to show the menu, the new deal, the timings and a hiring ad together, people remember none of it.",
              ur: "Ek post, ek paigham. Agar aap menu, naya deal, timings aur naukri ka ishtehar sab ek saath dikhayein to log kuch bhi yaad nahi rakhte.",
            },
            {
              en: "Every business post needs a call to action: 'Order on WhatsApp 03XX-XXXXXXX', 'Visit us in DHA Phase 5', or 'Tap the link in bio'.",
              ur: "Har business post ko call to action chahiye: 'WhatsApp par order karein 03XX-XXXXXXX', 'DHA Phase 5 mein tashreef layein', ya 'Bio mein link dabayein'.",
            },
          ],
          example: {
            title: { en: "A brief for a burger deal", ur: "Burger deal ka brief" },
            body: {
              en: "Goal: more weekend orders. Audience: students near Gulshan, Karachi. Size: 1080 x 1350 portrait post. Headline: 'Zinger + Fries + Drink: Rs 650'. Style: bold, red and yellow brand colours, real burger photo. Call to action: 'Order on Foodpanda or WhatsApp 03XX-XXXXXXX'.",
              ur: "Goal: weekend par zyada orders. Audience: Gulshan, Karachi ke qareeb students. Size: 1080 x 1350 portrait post. Headline: 'Zinger + Fries + Drink: Rs 650'. Style: bold, red aur yellow brand colours, asli burger ki photo. Call to action: 'Foodpanda ya WhatsApp 03XX-XXXXXXX par order karein'.",
            },
          },
          takeaways: [
            { en: "Write the brief first: goal, audience, size, text, style, call to action.", ur: "Pehle brief likhein: goal, audience, size, text, style, call to action." },
            { en: "One post carries one message.", ur: "Ek post mein ek paigham." },
            { en: "Always tell people what to do next.", ur: "Hamesha logon ko batayein aage kya karna hai." },
          ],
          exercises: [
            {
              slug: "cv-2-1-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Which is a clear call to action for a bakery post?", ur: "Bakery post ke liye wazeh call to action kaun sa hai?" },
              options: [
                { id: "a", text: { en: "We love cakes!", ur: "We love cakes!" } },
                { id: "b", text: { en: "Order on WhatsApp: 03XX-XXXXXXX", ur: "Order on WhatsApp: 03XX-XXXXXXX" } },
                { id: "c", text: { en: "Since 2019", ur: "Since 2019" } },
              ],
              correctAnswer: "b",
              explanation: { en: "It tells people exactly what to do and how.", ur: "Yeh logon ko saaf batata hai kya aur kaise karna hai." },
            },
            {
              slug: "c1",
              type: "short",
              checkType: "rubric",
              difficulty: 2,
              question: {
                en: "Write a short design brief for an Instagram post announcing a new Rs 150 chai and paratha breakfast deal at a small cafe in Lahore.",
                ur: "Lahore ke ek chhote cafe ki nayi Rs 150 chai paratha breakfast deal ke Instagram post ka mukhtasar design brief likhein.",
              },
              placeholder: { en: "Goal: ... Audience: ... Size: ... Headline: ... Style: ... Call to action: ...", ur: "Goal: ... Audience: ... Size: ... Headline: ... Style: ... Call to action: ..." },
              correctAnswer: "A brief with the goal and audience, the post size, the main headline, the style or colours, and a call to action.",
              criteria: {
                minWords: 15,
                points: [
                  { any: ["goal", "audience", "student", "office", "people", "customer", "more orders", "morning"], label: { en: "the goal or audience", ur: "goal ya audience" }, fix: { en: "Say what the post should achieve and who it is for.", ur: "Likhein post se kya hasil karna hai aur kis ke liye hai." } },
                  { any: ["1080", "square", "portrait", "story", "size"], label: { en: "the post size", ur: "post ka size" }, fix: { en: "Add the size, e.g. 1080 x 1350 portrait post.", ur: "Size likhein, jaise 1080 x 1350 portrait post." } },
                  { any: ["headline", "150", "chai", "paratha", "deal"], label: { en: "the main text", ur: "main text" }, fix: { en: "Write the headline, e.g. 'Chai + Paratha: Rs 150'.", ur: "Headline likhein, jaise 'Chai + Paratha: Rs 150'." } },
                  { any: ["colour", "color", "style", "font", "photo", "warm", "brown", "orange", "bold"], label: { en: "the style or colours", ur: "style ya colours" }, fix: { en: "Add the look: colours, font style or photo.", ur: "Look likhein: colours, font ka style ya photo." } },
                  { any: ["order", "visit", "whatsapp", "call", "dm", "link", "come", "tashreef"], label: { en: "a call to action", ur: "call to action" }, fix: { en: "Add what people should do, e.g. 'Visit us 8 to 11 am'.", ur: "Likhein log kya karein, jaise 'Subah 8 se 11 tashreef layein'." } },
                ],
                followUp: { en: "Can you write the brief with the goal, size, headline, style and call to action?", ur: "Kya aap goal, size, headline, style aur call to action ke saath brief likh sakte hain?" },
              },
              explanation: {
                en: "Example: 'Goal: more breakfast customers on weekdays, mainly students and office workers. Size: 1080 x 1350 portrait. Headline: Chai + Paratha: Rs 150. Style: warm brown and orange, real photo of the paratha. Call to action: Visit us 8 to 11 am, Main Boulevard Gulberg.'",
                ur: "Misal: 'Goal: hafte ke dinon mein zyada nashte ke customers, zyada tar students aur office walay. Size: 1080 x 1350 portrait. Headline: Chai + Paratha: Rs 150. Style: garam brown aur orange, paratha ki asli photo. Call to action: Subah 8 se 11, Main Boulevard Gulberg tashreef layein.'",
              },
            },
            {
              slug: "cv-2-1-q3",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "A single post should try to show the menu, timings, a deal and a job advert together.", ur: "Ek hi post mein menu, timings, deal aur naukri ka ishtehar sab ek saath dikhana chahiye." },
              options: TF,
              correctAnswer: "false",
              explanation: { en: "One post, one message. Split the rest into other posts.", ur: "Ek post, ek paigham. Baqi cheezein doosri posts mein dalein." },
            },
          ],
        },
        {
          slug: "flyers-posters",
          title: { en: "Flyers and posters", ur: "Flyers aur posters" },
          minutes: 6,
          objectives: [
            { en: "Plan the text of a flyer before designing it", ur: "Design se pehle flyer ka text plan karein" },
            { en: "Include the details people need to act", ur: "Woh tafseel shamil karein jo logon ko qadam uthane ke liye chahiye" },
            { en: "Set up a flyer for printing", ur: "Flyer ko print ke liye tayyar karein" },
          ],
          explanation: [
            {
              en: "Flyers are read from further away and in a hurry. Plan four parts: a big headline, two or three key details, contact information, and a call to action.",
              ur: "Flyers door se aur jaldi mein parhe jate hain. Chaar hissay plan karein: bari headline, do teen aham tafseel, rabte ki maloomat, aur call to action.",
            },
            {
              en: "Key details answer what, when and how much: classes offered, timings, fees, dates or address. Leave out anything a reader does not need to decide.",
              ur: "Aham tafseel kya, kab aur kitna ka jawab deti hai: classes, timings, fees, tareekhein ya address. Woh sab nikaal dein jo parhne wale ko faisla karne ke liye zaroori nahi.",
            },
            {
              en: "For printing, use the A4 size, keep text away from the edges, and download as 'PDF Print'. Check the phone number twice: a wrong digit wastes the whole print run.",
              ur: "Print ke liye A4 size use karein, text kinaron se door rakhein, aur 'PDF Print' ke tor par download karein. Phone number do baar check karein: ek ghalat hindsa saari printing zaya kar deta hai.",
            },
          ],
          example: {
            title: { en: "A tuition centre flyer", ur: "Tuition centre ka flyer" },
            body: {
              en: "Headline: 'Matric and FSc Maths: Admissions Open'. Details: 'Classes 9 to 12, evening batches 4 to 7 pm, Rs 3,000 a month'. Contact: 'Satellite Town, Rawalpindi, 03XX-XXXXXXX'. Call to action: 'Book a free trial class this week'.",
              ur: "Headline: 'Matric aur FSc Maths: Admissions Open'. Tafseel: 'Class 9 se 12, sham 4 se 7 batches, Rs 3,000 mahana'. Rabta: 'Satellite Town, Rawalpindi, 03XX-XXXXXXX'. Call to action: 'Is hafte free trial class book karein'.",
            },
          },
          takeaways: [
            { en: "Headline, key details, contact, call to action.", ur: "Headline, aham tafseel, rabta, call to action." },
            { en: "Only the details people need to decide.", ur: "Sirf woh tafseel jo faisle ke liye zaroori hai." },
            { en: "A4, margins, PDF Print, and check the phone number.", ur: "A4, margins, PDF Print, aur phone number check karein." },
          ],
          exercises: [
            {
              slug: "cv-2-2-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Which download type is best for a flyer you will send to a printing shop?", ur: "Printing shop ko bhejne wale flyer ke liye kaun sa download type behtar hai?" },
              options: [
                { id: "a", text: { en: "PDF Print", ur: "PDF Print" } },
                { id: "b", text: { en: "MP4 video", ur: "MP4 video" } },
                { id: "c", text: { en: "GIF", ur: "GIF" } },
              ],
              correctAnswer: "a",
              explanation: { en: "PDF Print keeps high quality for printing.", ur: "PDF Print printing ke liye high quality rakhta hai." },
            },
            {
              slug: "c2",
              type: "short",
              checkType: "rubric",
              difficulty: 2,
              question: {
                en: "Plan the text for an A4 flyer for a computer course centre in Faisalabad: write the headline, the key details, the contact information and the call to action.",
                ur: "Faisalabad ke ek computer course centre ke A4 flyer ka text plan karein: headline, aham tafseel, rabte ki maloomat aur call to action likhein.",
              },
              placeholder: { en: "Headline: ... Details: ... Contact: ... Call to action: ...", ur: "Headline: ... Details: ... Contact: ... Call to action: ..." },
              correctAnswer: "A headline, two or three key details (courses, timings, fees), contact details (address or phone), and a call to action.",
              criteria: {
                minWords: 15,
                points: [
                  { any: ["headline", "admission", "learn", "course", "computer"], label: { en: "a headline", ur: "headline" }, fix: { en: "Add a short headline, e.g. 'Learn Computer Skills: Admissions Open'.", ur: "Mukhtasar headline likhein, jaise 'Computer Skills Seekhein: Admissions Open'." } },
                  { any: ["ms office", "excel", "word", "graphic", "class", "batch", "timing", "pm", "am", "fee", "rs", "month", "week"], label: { en: "key details", ur: "aham tafseel" }, fix: { en: "Add what courses, timings and fees.", ur: "Courses, timings aur fees likhein." } },
                  { any: ["03", "phone", "call", "whatsapp", "address", "road", "bazar", "town", "faisalabad"], label: { en: "contact information", ur: "rabte ki maloomat" }, fix: { en: "Add a phone number or address.", ur: "Phone number ya address likhein." } },
                  { any: ["enrol", "enroll", "register", "book", "visit", "join", "call now", "apply", "free"], label: { en: "a call to action", ur: "call to action" }, fix: { en: "Tell people what to do, e.g. 'Register this week for a free demo class'.", ur: "Batayein log kya karein, jaise 'Is hafte free demo class ke liye register karein'." } },
                ],
                followUp: { en: "Can you write all four parts: headline, details, contact and call to action?", ur: "Kya aap chaaron hissay likh sakte hain: headline, tafseel, rabta aur call to action?" },
              },
              explanation: {
                en: "Example: 'Headline: Learn MS Office and Graphic Design. Details: 2-month courses, morning and evening batches, Rs 4,000 a month. Contact: Susan Road, Faisalabad, 03XX-XXXXXXX. Call to action: Register this week for a free demo class.'",
                ur: "Misal: 'Headline: MS Office aur Graphic Design Seekhein. Tafseel: 2 mahine ke courses, subah aur sham ke batches, Rs 4,000 mahana. Rabta: Susan Road, Faisalabad, 03XX-XXXXXXX. Call to action: Is hafte free demo class ke liye register karein.'",
              },
            },
            {
              slug: "cv-2-2-q3",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "On a printed flyer, it is safe to put text right at the edge of the page.", ur: "Printed flyer par text bilkul page ke kinare par rakhna mehfooz hai." },
              options: TF,
              correctAnswer: "false",
              explanation: { en: "Printers can cut the edges. Keep text inside a margin.", ur: "Printer kinare kaat sakte hain. Text margin ke andar rakhein." },
            },
          ],
        },
        {
          slug: "brand-kit",
          title: { en: "A simple brand kit", ur: "Simple brand kit" },
          minutes: 6,
          objectives: [
            { en: "Choose two or three brand colours", ur: "Do ya teen brand colours chunein" },
            { en: "Pick a heading font and a body font", ur: "Heading aur body ke liye font chunein" },
            { en: "Write simple rules so every design matches", ur: "Aasaan usool likhein taake har design mel khaye" },
          ],
          explanation: [
            {
              en: "A brand kit is the small set of choices that makes every post look like the same business: a logo, two or three colours, two fonts and a few rules.",
              ur: "Brand kit chand faislon ka set hai jo har post ko ek hi business ki dikhata hai: logo, do teen colours, do fonts aur chand usool.",
            },
            {
              en: "Write colours as hex codes, for example #8B4513 for a warm brown, so they stay exactly the same every time. Choose one main colour, one accent colour, and a neutral like white or cream.",
              ur: "Colours hex codes mein likhein, jaise garam brown ke liye #8B4513, taake har baar bilkul wohi rahein. Ek main colour, ek accent colour, aur safed ya cream jaisa neutral chunein.",
            },
            {
              en: "Add simple rules, such as 'logo always top left', 'prices always in the accent colour' or 'only real product photos'. You can save colours and fonts in Canva's Brand Kit (some brand features need Canva Pro) or just keep them in a note.",
              ur: "Aasaan usool shamil karein, jaise 'logo hamesha upar baayein', 'prices hamesha accent colour mein' ya 'sirf asli product photos'. Aap colours aur fonts Canva ke Brand Kit mein save kar sakte hain (kuch brand features ke liye Canva Pro chahiye) ya bas ek note mein rakh lein.",
            },
          ],
          example: {
            title: { en: "A pickle brand from Hyderabad", ur: "Hyderabad ka achaar brand" },
            body: {
              en: "Logo: a jar with the name 'Nani's Achaar' in a round badge. Colours: mustard #D4A017, deep red #8B0000, cream #FFF8E7. Fonts: a bold serif for headings, a clean sans-serif for text. Rules: logo bottom right, prices in red, always a real jar photo.",
              ur: "Logo: ek martaban jis par gol badge mein 'Nani's Achaar' likha hai. Colours: mustard #D4A017, gehra laal #8B0000, cream #FFF8E7. Fonts: headings ke liye bold serif, text ke liye saaf sans-serif. Usool: logo neeche daayein, prices laal mein, hamesha martaban ki asli photo.",
            },
          },
          takeaways: [
            { en: "Logo, 2 or 3 colours, 2 fonts, a few rules.", ur: "Logo, 2 ya 3 colours, 2 fonts, chand usool." },
            { en: "Use hex codes to keep colours exact.", ur: "Colours bilkul sahi rakhne ke liye hex codes use karein." },
            { en: "Rules keep every design consistent.", ur: "Usool har design ko yaksaan rakhte hain." },
          ],
          exercises: [
            {
              slug: "cv-2-3-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Why write brand colours as hex codes like #8B4513?", ur: "Brand colours ko #8B4513 jaise hex codes mein kyun likhein?" },
              options: [
                { id: "a", text: { en: "So the colour is exactly the same every time", ur: "Taake colour har baar bilkul wohi rahe" } },
                { id: "b", text: { en: "Because Canva cannot show colours otherwise", ur: "Kyunke Canva warna colours nahi dikha sakta" } },
                { id: "c", text: { en: "To make the file smaller", ur: "File chhoti karne ke liye" } },
              ],
              correctAnswer: "a",
              explanation: { en: "A hex code is an exact colour, so every design matches.", ur: "Hex code ek bilkul sahi colour hai, is liye har design mel khata hai." },
            },
            {
              slug: "c3",
              type: "short",
              checkType: "rubric",
              difficulty: 3,
              question: {
                en: "Describe a simple brand kit for a home bakery in Islamabad called 'Meethi Yaadein': give its colours, fonts, a logo idea and at least one rule for using them.",
                ur: "Islamabad ki ek home bakery 'Meethi Yaadein' ke liye simple brand kit bayan karein: is ke colours, fonts, logo ka idea aur inhein use karne ka kam az kam ek usool batayein.",
              },
              placeholder: { en: "Colours: ... Fonts: ... Logo: ... Rule: ...", ur: "Colours: ... Fonts: ... Logo: ... Usool: ..." },
              correctAnswer: "Two or three named colours (ideally hex codes), a heading and body font, a logo idea, and at least one usage rule.",
              criteria: {
                minWords: 15,
                points: [
                  { any: ["#", "pink", "brown", "cream", "white", "gold", "red", "peach", "chocolate", "colour", "color"], label: { en: "brand colours", ur: "brand colours" }, fix: { en: "Name 2 or 3 colours, ideally with hex codes like #F4C2C2.", ur: "2 ya 3 colours likhein, behtar hai hex codes ke saath jaise #F4C2C2." } },
                  { any: ["font", "serif", "script", "sans", "heading", "body"], label: { en: "fonts", ur: "fonts" }, fix: { en: "Choose a heading font and a body font.", ur: "Heading aur body ke liye font chunein." } },
                  { any: ["logo", "icon", "badge", "cupcake", "cake", "whisk", "symbol"], label: { en: "a logo idea", ur: "logo ka idea" }, fix: { en: "Describe a simple logo, e.g. a cupcake icon with the name.", ur: "Simple logo bayan karein, jaise naam ke saath cupcake icon." } },
                  { any: ["always", "never", "only", "rule", "every", "top", "bottom", "corner"], label: { en: "a usage rule", ur: "istemaal ka usool" }, fix: { en: "Add a rule, e.g. 'logo always in the top left corner'.", ur: "Usool likhein, jaise 'logo hamesha upar baayein kone mein'." } },
                ],
                followUp: { en: "Can you list the colours, fonts, logo idea and one rule?", ur: "Kya aap colours, fonts, logo idea aur ek usool likh sakte hain?" },
              },
              explanation: {
                en: "Example: 'Colours: soft pink #F4C2C2, chocolate brown #5C3317, cream #FFF8E7. Fonts: a bold rounded sans-serif for headings (with script for one or two words only, like the name), and a simple sans-serif for text. Logo: a cupcake with a heart, the name below. Rules: logo always top left, prices always in brown, only real photos of our cakes.'",
                ur: "Misal: 'Colours: halka pink #F4C2C2, chocolate brown #5C3317, cream #FFF8E7. Fonts: headings ke liye bold gol sans-serif (script sirf ek do alfaz ke liye, jaise naam), text ke liye simple sans-serif. Logo: dil wala cupcake, neeche naam. Usool: logo hamesha upar baayein, prices hamesha brown mein, sirf hamare cakes ki asli photos.'",
              },
            },
          ],
        },
        {
          slug: "exporting-sharing",
          title: { en: "Downloading and sharing designs", ur: "Designs download aur share karna" },
          minutes: 4,
          objectives: [
            { en: "Pick the right file type for each use", ur: "Har kaam ke liye sahi file type chunein" },
            { en: "Share designs for feedback", ur: "Feedback ke liye designs share karein" },
            { en: "Check a design before posting", ur: "Post karne se pehle design check karein" },
          ],
          explanation: [
            {
              en: "PNG keeps text and graphics sharp, good for posts with lots of text. JPG makes smaller files, good for photos. PDF Print is for printing. MP4 is for designs with animation.",
              ur: "PNG text aur graphics ko tez (sharp) rakhta hai, zyada text wali posts ke liye achha. JPG chhoti files banata hai, photos ke liye achha. PDF Print printing ke liye hai. MP4 animation wale designs ke liye.",
            },
            {
              en: "To get feedback, use Share and send a view-only link to the owner, or download and send it on WhatsApp. Give edit access only to people who should change the design.",
              ur: "Feedback ke liye Share use kar ke owner ko view-only link bhejein, ya download kar ke WhatsApp par bhejein. Edit access sirf unhein dein jinhein design badalna ho.",
            },
            {
              en: "Before posting, check on your phone: is the main text readable on a small screen? Are the price, date and phone number correct? Is anything too close to the edge?",
              ur: "Post karne se pehle apne phone par check karein: kya chhoti screen par main text parha ja raha hai? Kya price, tareekh aur phone number sahi hain? Kya koi cheez kinare ke bohat qareeb hai?",
            },
          ],
          example: {
            title: { en: "A last check that saved money", ur: "Aakhri check jis ne paise bachaye" },
            body: {
              en: "Before printing 500 flyers, Zara opened the PDF on her phone and noticed the number said 0300-123456 with a digit missing. Fixing it took a minute. Reprinting would have cost Rs 3,000.",
              ur: "500 flyers print karane se pehle Zara ne PDF phone par khola aur dekha ke number 0300-123456 mein ek hindsa kam tha. Theek karne mein ek minute laga. Dobara print karane par Rs 3,000 lagte.",
            },
          },
          takeaways: [
            { en: "PNG for text-heavy posts, JPG for photos, PDF Print for printing.", ur: "Zyada text wali posts ke liye PNG, photos ke liye JPG, printing ke liye PDF Print." },
            { en: "Share view-only links for feedback.", ur: "Feedback ke liye view-only links share karein." },
            { en: "Check text, numbers and edges on a phone first.", ur: "Pehle phone par text, numbers aur kinare check karein." },
          ],
          exercises: [
            {
              slug: "cv-2-4-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "You'll post a sale graphic with lots of writing on Instagram. Which file type keeps the text sharpest on screen?", ur: "Aap zyada likhai wali sale graphic Instagram par post karenge. Screen par text ko sab se sharp kaun si file type rakhti hai?" },
              options: [
                { id: "a", text: { en: "PNG", ur: "PNG" } },
                { id: "b", text: { en: "MP4", ur: "MP4" } },
                { id: "c", text: { en: "JPG", ur: "JPG" } },
              ],
              correctAnswer: "a",
              explanation: { en: "PNG keeps text and graphics crisp for screens. JPG blurs the edges of text, and PDF Print is for printing.", ur: "PNG screens ke liye text aur graphics ko saaf rakhta hai. JPG text ke kinare dhundla karta hai, aur PDF Print chhapai ke liye hai." },
            },
            {
              slug: "cv-2-4-q2",
              type: "scenario",
              checkType: "choice",
              difficulty: 2,
              scenario: {
                en: "You made a poster for a shop owner who wants to look at it and say what to change, but not edit it himself.",
                ur: "Aap ne ek dukaandar ke liye poster banaya hai jo usay dekh kar batana chahta hai kya badalna hai, lekin khud edit nahi karna chahta.",
              },
              question: { en: "How should you share it?", ur: "Aap ko kaise share karna chahiye?" },
              options: [
                { id: "a", text: { en: "Send a view-only link or the downloaded image", ur: "View-only link ya download ki hui image bhejein" } },
                { id: "b", text: { en: "Give him full edit access to your whole Canva account", ur: "Usay apne poore Canva account ka edit access dein" } },
                { id: "c", text: { en: "Print it and post it to him", ur: "Print kar ke usay bhejein" } },
              ],
              correctAnswer: "a",
              explanation: { en: "View-only is enough for feedback and keeps your design safe.", ur: "Feedback ke liye view-only kaafi hai aur aap ka design mehfooz rehta hai." },
            },
            {
              slug: "cv-2-4-q3",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Checking a design on your phone before posting is a waste of time because it looks the same on a laptop.", ur: "Post karne se pehle phone par design check karna waqt ka zaya hai kyunke laptop par bhi waisa hi lagta hai." },
              options: TF,
              correctAnswer: "false",
              explanation: { en: "Most people see posts on phones. Small text that looks fine on a laptop can be unreadable on a phone.", ur: "Zyada tar log posts phone par dekhte hain. Jo chhota text laptop par theek lagta hai woh phone par parha nahi jata." },
            },
          ],
        },
      ],
    },
  ],
};
