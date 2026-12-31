# Official university contact directory

## Purpose

The assistant previously could append invented contact details from a small local model. On 31 December 2026 the contact lookup was expanded using public official JUST department staff lists, deanship and contact pages. The new lookup runs before Ollama and returns only published contact records, their source links and a clarification when it cannot verify a recipient. It works offline against the bundled snapshot. It neither retrains Ollama nor sends student messages to the university website.

## Coverage and sources

- 112 distinct public professional staff identities across Computer Science, Software Engineering, Computer Information Systems, Cyber Security, Computer Engineering, and Network Engineering and Security (partial list). Four retained English-directory records from 8 December are marked as older records; current affiliations are not asserted.
- Seven leadership roles: the six departmental heads and the dean of Computer and Information Technology.
- 12 office or professional contact entries, including admissions, student affairs, central IT support, the central university contact, financial affairs director, library, medicine and accessibility services.
- Source URLs and review dates appear in [the generated inventory](UNIVERSITY-SOURCES.md). [Academic directory](https://www.just.edu.jo/Academics/Pages/default.aspx), [official staff phone directory](https://www.just.edu.jo/TelDir/Pages/SearchByName.aspx) and [university home](https://www.just.edu.jo/Pages/Default.aspx) provide navigation for other university departments.

This is a reviewed static snapshot, not a crawl of all JUST sites or a guarantee that staff appointments and contacts remain current. Some official pages were accessible through indexed excerpts when direct automated retrieval was rejected; index data can lag the live website. Arabic or English naming variants can be incomplete. Missing names, addresses, private mobile numbers, office hours and current office locations are never filled in by guessing.

## Try it

| Student question | Expected behaviour |
| --- | --- |
| اسمع بدي اتواصل مع رئيس قسم علوم الحاسوب | Return the published chair name, professional address, listed university extensions, and official references. |
| ايميله | Use the most recent substantive student question to retain the recipient. |
| رقم الدكتور الشخصي | Do not supply a guessed or private phone number. |
| ايميل دكتورة فرح الشنيك | Match the reviewed staff record. |
| What is the email of Yaser Jararweh? | Match the English name alias. |
| ايميل دكتور احمد | Ask for a specific full name or department. |
| ايميل رئيس قسم غير موجود بالدليل | Explain the limitation and link to official university navigation. |

The existing Qwen 1.5B local model and its startup commands are unchanged. Known contacts and their clarification replies do not make an inference request, reducing CPU work. In other assistant responses, generated email and phone-like text is rejected rather than appended to verified guidance.

## Maintenance and verification

Contact records and exact source links are in `server/official-contact-data.js`; the bilingual matcher and contextual lookup are in `server/official-contacts.js`. Review new institutional contact facts against the official website before adding a record; use only published professional details. Update review dates, regenerate the inventory with `npm run docs`, and run `npm run check`. The contact regression tests in `tests/official-contacts.test.js` exercise both the answer pipeline and the authenticated HTTP assistant with an unavailable model. They test the original bad-answer scenario, follow-ups, ambiguous recipients, validated public addresses and rejection of fabricated details. They validate the program's behaviour, not whether the university subsequently changed its directory.
