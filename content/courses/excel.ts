import type { CourseDef, SheetData } from "../types";

// Excel for Work. Three lessons: SUM, SUMIF, IF.
// Exercises x1, x2, x3 are marked by the n8n workflow. Their question text must
// match the rubric inside n8n. If you change a question here, change n8n too.

/** Shared sample sheet. Row 1 is the header, data is in A2:C9. */
export const salesSheet: SheetData = {
  columns: ["Branch", "Month", "Sales (PKR)"],
  rows: [
    ["Lahore", "Jan", 120000],
    ["Karachi", "Jan", 150000],
    ["Islamabad", "Jan", 90000],
    ["Lahore", "Feb", 135000],
    ["Karachi", "Feb", 160000],
    ["Islamabad", "Feb", 80000],
    ["Lahore", "Mar", 140000],
    ["Karachi", "Mar", 175000],
  ],
};

const sheetNote = {
  en: "Use the sample sheet above. Data is in A2:C9 (Branch in A, Month in B, Sales in C).",
  ur: "Upar wali sample sheet use karein. Data A2:C9 mein hai (Branch A mein, Month B mein, Sales C mein).",
};

export const excelCourse: CourseDef = {
  slug: "excel-for-work",
  name: { en: "Excel for Work", ur: "Kaam ke liye Excel" },
  description: {
    en: "The formulas office jobs ask for first, practised on a real sales sheet in PKR.",
    ur: "Woh formulas jo office jobs mein sab se pehle chahiye, PKR ki asal sales sheet par practice.",
  },
  skillCategory: "Office Skills",
  difficulty: "beginner",
  status: "published",
  icon: "sheet",
  modules: [
    {
      slug: "core-formulas",
      title: { en: "Core formulas", ur: "Bunyadi formulas" },
      description: { en: "SUM, SUMIF and IF on a branch sales sheet.", ur: "Branch sales sheet par SUM, SUMIF aur IF." },
      contentLevel: "full",
      lessons: [
        {
          slug: "sum",
          title: { en: "SUM: add a column", ur: "SUM: column jama karna" },
          minutes: 4,
          sheet: salesSheet,
          objectives: [
            { en: "Write a SUM formula with a range", ur: "Range ke saath SUM formula likh saken" },
            { en: "Read a range like C2:C9", ur: "C2:C9 jaisi range parh saken" },
          ],
          explanation: [
            {
              en: "SUM adds numbers. You give it a range: the first cell, a colon, and the last cell. =SUM(C2:C9) adds every cell from C2 down to C9.",
              ur: "SUM numbers jama karta hai. Aap ise range dete hain: pehla cell, colon, aur aakhri cell. =SUM(C2:C9) C2 se C9 tak har cell jama karta hai.",
            },
            {
              en: "Every formula starts with =. Without it, Excel shows your text instead of calculating.",
              ur: "Har formula = se shuru hota hai. Is ke baghair Excel hisaab nahi karta, sirf text dikhata hai.",
            },
          ],
          example: {
            title: { en: "Total of January only", ur: "Sirf January ka total" },
            body: {
              en: "January rows are C2 to C4. =SUM(C2:C4) gives 120,000 + 150,000 + 90,000 = PKR 360,000.",
              ur: "January ki rows C2 se C4 hain. =SUM(C2:C4) deta hai 120,000 + 150,000 + 90,000 = PKR 360,000.",
            },
          },
          takeaways: [
            { en: "Start with =, then the function, then the range.", ur: "Pehle =, phir function, phir range." },
            { en: "C2:C9 means C2 to C9.", ur: "C2:C9 ka matlab C2 se C9 tak." },
          ],
          exercises: [
            {
              slug: "xl-sum-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "Which formula adds all sales in the sheet?", ur: "Kaun sa formula sheet ki saari sales jama karta hai?" },
              options: [
                { id: "a", text: { en: "=SUM(A2:A9)", ur: "=SUM(A2:A9)" } },
                { id: "b", text: { en: "=SUM(C2:C9)", ur: "=SUM(C2:C9)" } },
                { id: "c", text: { en: "SUM C2 to C9", ur: "SUM C2 to C9" } },
                { id: "d", text: { en: "=ADD(C2:C9)", ur: "=ADD(C2:C9)" } },
              ],
              correctAnswer: "b",
              explanation: { en: "Sales are in column C, and the formula needs = and SUM.", ur: "Sales column C mein hain, aur formula ko = aur SUM chahiye." },
            },
            {
              slug: "xl-sum-q2",
              type: "short",
              checkType: "number",
              difficulty: 1,
              question: { en: "What is the total of all sales in PKR? (number only)", ur: "Saari sales ka total PKR mein kitna hai? (sirf number)" },
              scenario: sheetNote,
              placeholder: { en: "e.g. 500000", ur: "jaise 500000" },
              correctAnswer: 1050000,
              explanation: { en: "120,000 + 150,000 + 90,000 + 135,000 + 160,000 + 80,000 + 140,000 + 175,000 = 1,050,000.", ur: "120,000 + 150,000 + 90,000 + 135,000 + 160,000 + 80,000 + 140,000 + 175,000 = 1,050,000." },
            },
            {
              slug: "x1",
              type: "short",
              checkType: "formula",
              difficulty: 2,
              question: {
                en: "Write a formula for cell C10 that adds all the sales in the sheet.",
                ur: "Cell C10 ke liye formula likhein jo sheet ki saari sales jama kare.",
              },
              scenario: sheetNote,
              placeholder: { en: "=...", ur: "=..." },
              correctAnswer: "=SUM(C2:C9)",
              criteria: {
                accepted: ["=SUM(C2:C9)", "=SUM(C2,C3,C4,C5,C6,C7,C8,C9)", "=SUM(C:C)"],
                fn: "SUM",
                mustContain: [
                  { text: "C2:C9", label: { en: "the range C2:C9", ur: "range C2:C9" }, fix: { en: "Use the sales range C2:C9.", ur: "Sales ki range C2:C9 use karein." } },
                ],
              },
              explanation: { en: "=SUM(C2:C9) adds every sales value and gives 1,050,000.", ur: "=SUM(C2:C9) har sales value jama kar ke 1,050,000 deta hai." },
            },
          ],
        },
        {
          slug: "sumif",
          title: { en: "SUMIF: add with a condition", ur: "SUMIF: shart ke saath jama" },
          minutes: 5,
          sheet: salesSheet,
          objectives: [
            { en: "Write a SUMIF with range, criteria and sum range", ur: "Range, criteria aur sum range ke saath SUMIF likh saken" },
            { en: "Total sales for one branch", ur: "Ek branch ki sales ka total nikal saken" },
          ],
          explanation: [
            {
              en: "SUMIF adds only the rows that match a condition. It has three parts: =SUMIF(where to look, what to match, what to add).",
              ur: "SUMIF sirf woh rows jama karta hai jo shart poori karein. Is ke teen hissay hain: =SUMIF(kahan dekhna hai, kya match karna hai, kya jama karna hai).",
            },
            {
              en: "Text criteria go in double quotes: \"Lahore\". The first and third ranges must be the same size.",
              ur: "Text criteria double quotes mein: \"Lahore\". Pehli aur teesri range ka size barabar ho.",
            },
          ],
          example: {
            title: { en: "February total", ur: "February ka total" },
            body: {
              en: "=SUMIF(B2:B9,\"Feb\",C2:C9) looks in the Month column for Feb and adds those sales: 135,000 + 160,000 + 80,000 = PKR 375,000.",
              ur: "=SUMIF(B2:B9,\"Feb\",C2:C9) Month column mein Feb dhoondta hai aur un ki sales jama karta hai: 135,000 + 160,000 + 80,000 = PKR 375,000.",
            },
          },
          takeaways: [
            { en: "Order: range, criteria, sum range.", ur: "Tarteeb: range, criteria, sum range." },
            { en: "Put text in double quotes.", ur: "Text double quotes mein likhein." },
          ],
          exercises: [
            {
              slug: "xl-sumif-q1",
              type: "mcq",
              checkType: "choice",
              difficulty: 1,
              question: { en: "In =SUMIF(A2:A9,\"Karachi\",C2:C9), what does C2:C9 do?", ur: "=SUMIF(A2:A9,\"Karachi\",C2:C9) mein C2:C9 kya karta hai?" },
              options: [
                { id: "a", text: { en: "It is where Excel looks for Karachi", ur: "Yahan Excel Karachi dhoondta hai" } },
                { id: "b", text: { en: "It holds the values that get added", ur: "Is mein woh values hain jo jama hoti hain" } },
                { id: "c", text: { en: "It is the condition", ur: "Yeh shart hai" } },
              ],
              correctAnswer: "b",
              explanation: { en: "The third part is the sum range.", ur: "Teesra hissa sum range hai." },
            },
            {
              slug: "xl-sumif-q2",
              type: "short",
              checkType: "number",
              difficulty: 2,
              question: { en: "What are total Karachi sales in PKR? (number only)", ur: "Karachi ki kul sales PKR mein kitni hain? (sirf number)" },
              scenario: sheetNote,
              placeholder: { en: "e.g. 300000", ur: "jaise 300000" },
              correctAnswer: 485000,
              explanation: { en: "150,000 + 160,000 + 175,000 = 485,000.", ur: "150,000 + 160,000 + 175,000 = 485,000." },
            },
            {
              slug: "x2",
              type: "short",
              checkType: "formula",
              difficulty: 2,
              question: {
                en: "Write a SUMIF formula that totals the sales for Lahore only.",
                ur: "SUMIF formula likhein jo sirf Lahore ki sales ka total nikale.",
              },
              scenario: sheetNote,
              placeholder: { en: "=SUMIF(...)", ur: "=SUMIF(...)" },
              correctAnswer: "=SUMIF(A2:A9,\"Lahore\",C2:C9)",
              criteria: {
                accepted: ["=SUMIF(A2:A9,\"LAHORE\",C2:C9)", "=SUMIF(A:A,\"LAHORE\",C:C)", "=SUMIFS(C2:C9,A2:A9,\"LAHORE\")"],
                fn: "SUMIF",
                mustContain: [
                  { text: "A2:A9", label: { en: "the Branch range A2:A9", ur: "Branch range A2:A9" }, fix: { en: "Look for Lahore in the Branch column A2:A9.", ur: "Lahore ko Branch column A2:A9 mein dhoondein." } },
                  { text: "\"LAHORE\"", label: { en: "\"Lahore\" in double quotes", ur: "\"Lahore\" double quotes mein" }, fix: { en: "Write the criteria as \"Lahore\" with double quotes.", ur: "Criteria \"Lahore\" double quotes ke saath likhein." } },
                  { text: "C2:C9", label: { en: "the sum range C2:C9", ur: "sum range C2:C9" }, fix: { en: "Add the Sales range C2:C9 as the third part.", ur: "Teesre hisse mein Sales range C2:C9 likhein." } },
                ],
              },
              explanation: { en: "=SUMIF(A2:A9,\"Lahore\",C2:C9) gives 395,000.", ur: "=SUMIF(A2:A9,\"Lahore\",C2:C9) 395,000 deta hai." },
            },
          ],
        },
        {
          slug: "if",
          title: { en: "IF: make a decision", ur: "IF: faisla karna" },
          minutes: 5,
          sheet: salesSheet,
          objectives: [
            { en: "Write an IF with a condition and two results", ur: "Shart aur do nataij ke saath IF likh saken" },
            { en: "Label rows as Target met or Below target", ur: "Rows ko Target met ya Below target likh saken" },
          ],
          explanation: [
            {
              en: "IF checks a condition and returns one value if true and another if false: =IF(condition, value if true, value if false).",
              ur: "IF ek shart check karta hai aur sahi ho to ek value, ghalat ho to doosri deta hai: =IF(shart, sahi ho to, ghalat ho to).",
            },
            {
              en: "Use comparison signs: >= (greater or equal), > , <, =. Text results go in double quotes.",
              ur: "Muqabla ke nishan use karein: >= (bara ya barabar), >, <, =. Text nataij double quotes mein.",
            },
          ],
          example: {
            title: { en: "Bonus check", ur: "Bonus check" },
            body: {
              en: "=IF(C3>=150000,\"Bonus\",\"No bonus\") returns Bonus for Karachi Jan, because 150,000 is equal to the target.",
              ur: "=IF(C3>=150000,\"Bonus\",\"No bonus\") Karachi Jan ke liye Bonus deta hai, kyunke 150,000 target ke barabar hai.",
            },
          },
          takeaways: [
            { en: "Condition first, then true value, then false value.", ur: "Pehle shart, phir sahi value, phir ghalat value." },
            { en: ">= includes the target number itself.", ur: ">= mein target number khud bhi shamil hai." },
          ],
          exercises: [
            {
              slug: "xl-if-q1",
              type: "true_false",
              checkType: "choice",
              difficulty: 1,
              question: { en: "In =IF(condition, value_if_true, value_if_false), the value if false is optional: if you leave it out, Excel shows FALSE when the condition isn't met.", ur: "=IF(condition, value_if_true, value_if_false) mein value_if_false optional hai: agar aap ise chhor dein to shart poori na hone par Excel FALSE dikhata hai." },
              options: [
                { id: "true", text: { en: "True", ur: "Sahi" } },
                { id: "false", text: { en: "False", ur: "Ghalat" } },
              ],
              correctAnswer: "true",
              explanation: { en: "IF has three parts, but only the condition and the value if true are required. It's still good practice to give a value if false, so the cell never shows a bare FALSE.", ur: "IF ke teen hissay hain, magar sirf shart aur value_if_true zaroori hain. Phir bhi value_if_false dena acha hai, taake cell mein sirf FALSE na aaye." },
            },
            {
              slug: "xl-if-q2",
              type: "mcq",
              checkType: "choice",
              difficulty: 2,
              question: { en: "For row 2 (Lahore, Jan, 120000), what does =IF(C2>=150000,\"Target met\",\"Below target\") return?", ur: "Row 2 (Lahore, Jan, 120000) ke liye =IF(C2>=150000,\"Target met\",\"Below target\") kya deta hai?" },
              options: [
                { id: "a", text: { en: "Target met", ur: "Target met" } },
                { id: "b", text: { en: "Below target", ur: "Below target" } },
                { id: "c", text: { en: "120000", ur: "120000" } },
              ],
              correctAnswer: "b",
              explanation: { en: "120,000 is less than 150,000, so the false value is shown.", ur: "120,000, 150,000 se kam hai, is liye ghalat wali value aati hai." },
            },
            {
              slug: "x3",
              type: "short",
              checkType: "formula",
              difficulty: 3,
              question: {
                en: "Write a formula for D2 that shows \"Target met\" if sales in C2 are 150,000 or more, otherwise \"Below target\".",
                ur: "D2 ke liye formula likhein jo \"Target met\" dikhaye agar C2 ki sales 150,000 ya zyada hon, warna \"Below target\".",
              },
              scenario: sheetNote,
              placeholder: { en: "=IF(...)", ur: "=IF(...)" },
              correctAnswer: "=IF(C2>=150000,\"Target met\",\"Below target\")",
              criteria: {
                accepted: ["=IF(C2>=150000,\"TARGET MET\",\"BELOW TARGET\")", "=IF(C2<150000,\"BELOW TARGET\",\"TARGET MET\")"],
                fn: "IF",
                mustContain: [
                  { text: "C2", label: { en: "the cell C2", ur: "cell C2" }, fix: { en: "Check the sales cell C2.", ur: "Sales cell C2 check karein." } },
                  { text: ">=150000", label: { en: "the condition >=150000", ur: "shart >=150000" }, fix: { en: "Use >= so that exactly 150,000 also counts.", ur: ">= use karein taake bilkul 150,000 bhi gina jaye." } },
                  { text: "\"TARGET MET\"", label: { en: "\"Target met\" in quotes", ur: "\"Target met\" quotes mein" }, fix: { en: "Put the text \"Target met\" in double quotes.", ur: "Text \"Target met\" double quotes mein likhein." } },
                  { text: "\"BELOW TARGET\"", label: { en: "\"Below target\" in quotes", ur: "\"Below target\" quotes mein" }, fix: { en: "Put the text \"Below target\" in double quotes.", ur: "Text \"Below target\" double quotes mein likhein." } },
                ],
              },
              explanation: { en: "=IF(C2>=150000,\"Target met\",\"Below target\")", ur: "=IF(C2>=150000,\"Target met\",\"Below target\")" },
            },
          ],
        },
      ],
    },
  ],
};
