// 10 שאלות על תור ב-C# (Queue<T> עם Insert / Remove / Head / IsEmpty)
// type: choice | output | fill   —   topic: commands | trace | code
const TOPICS = { commands: "פקודות", trace: "מעקב", code: "קידוד" };

const QUESTIONS = [
  {
    id: 1, topic: "commands", type: "choice",
    text: "מה מבצעת הפקודה <code>q.Insert(x)</code>?",
    options: [
      "מוסיפה את הערך x <b>לסוף</b> התור",
      "מוסיפה את הערך x לתחילת התור",
      "מוציאה את הערך הראשון בתור ומחזירה אותו",
      "מחזירה את הערך הראשון בתור בלי להוציאו"
    ],
    correct: 0,
    explanation: "תור פועל לפי עיקרון FIFO (נכנס ראשון, יוצא ראשון). הפקודה <code>Insert</code> תמיד מוסיפה איבר בסוף התור. איבר חדש לעולם לא נכנס לתחילה. תשובה ב' מתאימה למחסנית, ג' היא <code>Remove</code>, ד' היא <code>Head</code>."
  },
  {
    id: 2, topic: "commands", type: "choice",
    text: "איזו פקודה מחזירה את הערך הראשון בתור <b>מבלי להוציא אותו</b> מהתור?",
    options: ["<code>q.Remove()</code>", "<code>q.Head()</code>", "<code>q.IsEmpty()</code>", "<code>q.Insert()</code>"],
    correct: 1,
    explanation: "<code>Head()</code> רק &quot;מציצה&quot; לערך הראשון והתור נשאר ללא שינוי. <code>Remove()</code> מחזירה את הערך הראשון אבל גם מוציאה אותו. <code>IsEmpty()</code> מחזירה true/false בלבד. <code>Insert</code> מוסיפה איבר."
  },
  {
    id: 3, topic: "trace", type: "output",
    text: "מה יהיה הפלט של הקוד? (הפרידו בין מספרים ברווח)",
    code: `Queue<int> q = new Queue<int>();
q.Insert(5);
q.Insert(8);
q.Insert(3);
int x = q.Remove();
q.Insert(x * 2);
while (!q.IsEmpty())
    Console.Write(q.Remove() + " ");`,
    answer: "8 3 10",
    explanation: `אחרי שלוש הוספות: <code>5,8,3</code> (5 בראש). <code>Remove</code> מוציא 5 ושומר ב-x: <code>8,3</code>. מוסיפים 10 (5×2) לסוף: <code>8,3,10</code>. הלולאה מדפיסה בסדר ההוצאה: 8, 3, 10.<br><b>טעות נפוצה:</b> <code>10 8 3</code> (הנחה שהאיבר החדש נכנס לראש).`
  },
  {
    id: 4, topic: "trace", type: "output",
    text: "מה יהיה הפלט של הקוד?",
    code: `Queue<int> q = new Queue<int>();
q.Insert(2); q.Insert(4); q.Insert(6); q.Insert(8);
int s = 0;
while (!q.IsEmpty())
{
    int v = q.Remove();
    if (v % 4 == 0)
        s += v;
    else
        q.Insert(v + 1);
}
Console.WriteLine(s);`,
    answer: "24",
    explanation: `<table class="table table-sm table-bordered text-center mb-0 bg-white"><thead><tr><th>צעד</th><th>v</th><th>פעולה</th><th>תור אחרי</th><th>s</th></tr></thead><tbody>
<tr><td>1</td><td>2</td><td>מוסיפים 3</td><td dir="ltr">4,6,8,3</td><td>0</td></tr>
<tr><td>2</td><td>4</td><td>s+=4</td><td dir="ltr">6,8,3</td><td>4</td></tr>
<tr><td>3</td><td>6</td><td>מוסיפים 7</td><td dir="ltr">8,3,7</td><td>4</td></tr>
<tr><td>4</td><td>8</td><td>s+=8</td><td dir="ltr">3,7</td><td>12</td></tr>
<tr><td>5</td><td>3</td><td>מוסיפים 4</td><td dir="ltr">7,4</td><td>12</td></tr>
<tr><td>6</td><td>7</td><td>מוסיפים 8</td><td dir="ltr">4,8</td><td>12</td></tr>
<tr><td>7</td><td>4</td><td>s+=4</td><td dir="ltr">8</td><td>16</td></tr>
<tr><td>8</td><td>8</td><td>s+=8</td><td>ריק</td><td>24</td></tr></tbody></table>`
  },
  {
    id: 5, topic: "trace", type: "output",
    text: "מה יהיה הפלט של הקוד? (הפרידו בין הערכים ברווח)",
    code: `Queue<int> q = new Queue<int>();
for (int i = 1; i <= 5; i++)
    q.Insert(i);
int count = 0;
while (!q.IsEmpty())
{
    int a = q.Remove();
    if (!q.IsEmpty())
    {
        int b = q.Remove();
        q.Insert(a + b);
        count++;
    }
    else
        Console.Write(a + " ");
}
Console.Write(count);`,
    answer: "15 4",
    explanation: `תור התחלתי <code>1,2,3,4,5</code>.<br>סבב 1: 1+2=3 ← <code>3,4,5,3</code> (count=1).<br>סבב 2: 3+4=7 ← <code>5,3,7</code> (count=2).<br>סבב 3: 5+3=8 ← <code>7,8</code> (count=3).<br>סבב 4: 7+8=15 ← <code>15</code> (count=4).<br>סבב 5: נשאר רק 15, התור ריק אחרי ההוצאה ← מודפס <code>15 </code>. בסוף מודפס count=4. הפלט: <code>15 4</code>.`
  },
  {
    id: 6, topic: "code", type: "fill",
    text: "השלימו פעולה שמדפיסה את כל איברי התור <b>ומשאירה את התור המקורי שלם</b>.",
    code: `static void Print(Queue<int> q)
{
    Queue<int> temp = new Queue<int>();
    while (!q.{{1}}())
    {
        int x = q.{{2}}();
        Console.Write(x + " ");
        temp.{{3}}(x);
    }
    while (!temp.IsEmpty())
        q.Insert(temp.Remove());
}`,
    answers: ["IsEmpty", "Remove", "Insert"],
    explanation: "כדי לעבור על כל איברי התור חייבים להוציא אותם, ולכן שומרים כל איבר בתור עזר ומחזירים בסוף. הסדר המקורי נשמר כי <code>temp</code> נבנה באותו סדר."
  },
  {
    id: 7, topic: "code", type: "fill",
    text: "השלימו פעולה שמחזירה <code>true</code> אם הערך <code>num</code> קיים בתור, כשהתור נשאר ללא שינוי.",
    code: `static bool Contains(Queue<int> q, int num)
{
    bool found = false;
    Queue<int> temp = new Queue<int>();
    while (!q.IsEmpty())
    {
        int x = q.Remove();
        if (x == {{1}})
            found = true;
        temp.{{2}}(x);
    }
    while (!temp.IsEmpty())
        q.Insert(temp.{{3}}());
    return found;
}`,
    answers: ["num", "Insert", "Remove"],
    explanation: "משווים כל איבר שהוצא ל-<code>num</code>. אסור לעצור באמצע בלי להחזיר את האיברים, ולכן ממשיכים לרוקן את התור המקורי ורק אחר כך משחזרים אותו."
  },
  {
    id: 8, topic: "code", type: "fill",
    text: "השלימו פעולה שמחזירה את הערך הגדול ביותר בתור (התור אינו ריק) ומשאירה את התור שלם.",
    code: `static int Max(Queue<int> q)
{
    int max = q.{{1}}();
    Queue<int> temp = new Queue<int>();
    while (!q.IsEmpty())
    {
        int x = q.Remove();
        if (x > {{2}})
            max = x;
        temp.Insert(x);
    }
    while (!temp.IsEmpty())
        q.Insert(temp.Remove());
    return {{3}};
}`,
    answers: ["Head", "max", "max"],
    explanation: "מאתחלים את <code>max</code> בערך הראשון בעזרת <code>Head</code> (בלי להוציא אותו), משווים כל איבר ל-<code>max</code> הנוכחי ומעדכנים, ובסוף מחזירים את <code>max</code>."
  },
  {
    id: 9, topic: "code", type: "fill",
    text: "השלימו פעולה שמעבירה את כל איברי <code>q</code> לשני תורים: זוגיים ל-<code>even</code> ואי זוגיים ל-<code>odd</code>.",
    code: `static void Split(Queue<int> q, Queue<int> even, Queue<int> odd)
{
    while (!q.IsEmpty())
    {
        int x = q.{{1}}();
        if (x % 2 == {{2}})
            even.Insert(x);
        else
            {{3}}.Insert(x);
    }
}`,
    answers: ["Remove", "0", "odd"],
    explanation: "מוציאים איבר מהתור המקורי, מספר זוגי נותן שארית 0 בחלוקה ב-2 ולכן נכנס ל-<code>even</code>, וכל השאר נכנסים ל-<code>odd</code>. סדר האיברים בכל תור יחסי לסדרם המקורי."
  },
  {
    id: 10, topic: "code", type: "fill",
    text: "השלימו פעולה שמסירה מהתור את <b>כל</b> המופעים של הערך <code>val</code>, ומשאירה את שאר האיברים באותו סדר.",
    code: `static void RemoveValue(Queue<int> q, int val)
{
    Queue<int> temp = new Queue<int>();
    while (!q.{{1}}())
    {
        int x = q.Remove();
        if (x {{2}} val)
            temp.Insert(x);
    }
    while (!temp.IsEmpty())
        q.{{3}}(temp.Remove());
}`,
    answers: ["IsEmpty", "!=", "Insert"],
    explanation: "מעבירים לתור העזר רק איברים השונים מ-<code>val</code> (התנאי <code>!=</code>), ואז מחזירים אותם לתור המקורי בסדר המקורי. אין פקודה למחיקה מתוך התור, לכן הדרך היחידה היא סינון דרך תור עזר."
  }
];
