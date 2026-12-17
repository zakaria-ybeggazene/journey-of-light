# How to edit the texts of the Journey of Light

> **بالعربية باختصار:**
> - كل نصوص اللعبة في هذا المجلد، في ملفات نصية عادية تُفتح بأي محرر نصوص وتُحفظ بترميز UTF-8.
> - لكل لغة مجلد (ar وen وfr)، وفيه ملف لكل محطة باسم واحد في اللغات الثلاث.
> - غيّر النص بعد العناوين والكلمات الإنجليزية (when: وsource: وref: …) ولا تغيّر تلك الكلمات نفسها.
> - في الاختبار ضع [x] أمام جواب صحيح واحد فقط.
> - اجعل عدد الحقائق والعِبَر والأسئلة والأحاديث وترتيبها واحدًا في اللغات الثلاث.
> - استعمل الأرقام 0-9، ولا تستعمل الشرطة الطويلة.
> - بعد الحفظ افتح صفحة check.html لترى الأخطاء إن وُجدت، أو انقر مرتين على rebuild.cmd في مجلد المشروع.
> - على الموقع يكفي رفع الملف المعدَّل إلى المجلد نفسه.

All the words of the game are in this `content` folder. They are plain text files that you can open with any text editor:
- Notepad on Windows, TextEdit on Mac (choose Format > Make Plain Text) or gedit on Linux;
- better, a free editor such as VS Code or Notepad++.

Always save in **UTF-8**, which is the default in these editors.

You never need to open the program code to change:
- the stories;
- the lessons and their sources;
- the facts;
- the quiz questions and answers;
- the quoted verse and the hadith references;
- the station titles on the gates;
- the signs shown above the 3D scenes;
- the buttons and messages.

## The folders

```
content/
  stations.txt        the order of the stations and the eras (rarely changed)
  ar/  en/  fr/       one folder per language, with the same file names inside
    interface.md      buttons, messages, era names and the list of books
    01-arabia.md      station 1
    02-elephant.md    station 2
    …                 one file per station, numbered in the order of the journey
```

The number at the start of a file name is only there to help you find a station. To change the order of the stations, change the order of the lines in `stations.txt`; there's no need to rename the files.

## A station file

```
# The Battle of Uhud                  ← title (also written on the gate)
when: Shawwal 3 AH / 625 CE           ← date line

## kid | for children
The short story for children. Leave a blank line between paragraphs.

## adult | for adults
The longer story for adults.

## quote | quotation
“The verse or saying shown in the gold frame.”
source: Qur’an, Al ‘Imran 3:152

## facts | facts
- one fact per line, starting with "- "

## lessons | lessons
1. The text of the lesson.
   source: Al-Bouti, Fiqh al-Sira al-Nabawiyya, p. 327

## quiz | quiz: [x] marks the right answer
1. The question?
   - [ ] a wrong answer
   - [x] the right answer
   - [ ] another wrong answer

## hadith | hadith references
1. “The words of the hadith.”
   ref: Sahih al-Bukhari, no. 3039
   narrator: al-Bara’ ibn ‘Azib
   chain: حدثنا … (the isnad, in Arabic)
   grade: authentic (sahih)

## labels | signs in the 3D scene
title: The sign above the scene
archers: Another sign (the word before the colon is used by the program: do not change it)
```

### The rules

- **Keep the English words that the program reads:**
  - the headings (`## kid`, `## adult`, `## quote`, `## facts`, `## lessons`, `## quiz`, `## hadith`, `## labels`);
  - `when:`, `source:`, `ref:`, `narrator:`, `chain:` and `grade:`;
  - the label names before the colon.

  Change only the text after them. The word after the `|` in a heading is only a reminder for you.
- **Every quiz question must have exactly one `[x]`.**
- **The three languages must match.** For the same station, the English and French files must have the same number of facts, lessons, questions, answers and hadith references as the Arabic, **in the same order**, with the `[x]` on the same answer.
- **Numbers:** write 0-9, never ٠-٩.
- **No long dash** (the dash longer than a hyphen). Use a comma, a colon, brackets or two sentences.
- **Depiction rule:** the scenes never show the Prophet ﷺ, his family, the four caliphs or the angels. Only the words change here, so this rule is safe, but please keep it in mind when writing the signs.
- Lines between `<!--` and `-->` are notes for editors; the game ignores them.

## Check your changes

**1. The check page (no installation needed).**
- Open `check.html` from the same place as the game:
  - online: `https://your-address/check.html`;
  - on your computer: `http://localhost:8767/check.html` while the game is served.
- It lists every problem with the file name, for example "en/21-uhud.md: 4 lessons, the Arabic has 9".

**2. Or with Node.js installed:**
- Double-click `rebuild.cmd` (Windows), `rebuild.command` (Mac) or `rebuild.sh` (Linux) in the project folder.
- These scripts check the texts first and stop with a list of problems if something is wrong.
- When everything is correct, they rebuild the offline file and the web folder in `dist/`.

The game also writes the first problems in the browser console (F12), but it keeps running. A missing translation falls back to the Arabic text.

## Publishing the change

- **Website:** upload the changed `.md` files to the same place in the `content/` folder on your hosting. No other step is needed. Visitors see the change when they reload the page.
- **Offline file:** run the rebuild script and share the new `dist/Journey-of-Light-offline.zip`.
- **PowerPoint decks (Arabic):** rebuild them with `decks_v2/build_decks.js` (see `AGENTS.md`).
