# Changelog

Versions follow [Semantic Versioning](https://semver.org). Before 1.0 the API and the database tables may change between versions.

## Unreleased

Thank you to everyone who contributed to this version.

### Added

- Tests for the dashboard's number, title and year formatting, run on GitHub (#9).
- A BibTeX link on the page of a paper (#25).
- A "See the papers" button on the page of a venue, and a venue filter on the papers page (#38).
- An "Export CSV" button on the research board (#27).
- An "Export CSV" button for the papers per year on the pages of researchers and venues (#59).
- An export of the shown papers and researchers as CSV (#64).
- A field to choose a venue on the Papers page (#65).
- A link to all matching papers in the search dialog (#90).
- A venue can be compared with any other venue, not only with six large ones (#92).
- A filter for the type of paper on the Papers page (#99).
- The coauthor path between two researchers on the Network page (#111).
- A "Stop" button for the assistant, which keeps the part of the answer already shown (#114).
- The main topics of a venue on its page (#117).
- A click on a year in the chart of a venue opens its papers from that year (#120).
- The years and decades in the tables of the charts are links, so their papers can be opened with the keyboard (#115).
- A filter for the most frequent topic on the Researchers page (#135).
- The venue chosen for a comparison is kept in the address, so it stays when you reload, go back or share the link (#132).
- The page of a paper shows the first 20 authors, with a button for all of them (#133).
- Researchers and venues are found without typing the accents of their names, so "Ugur Cetintemel" finds "Ugur Çetintemel" (#140).
- A "Copy link" button on the Venues, Topics and Network pages (#141).
- A title search finds papers that contain all the words in any order. Words in double quotes keep their order (#144).
- Researchers are found with the last name first, as in "Stonebraker, Michael" (#162).
- Paper titles are found without typing their accents, so "Paul Erdos" finds "Paul Erdős" (#198).
- The assistant keeps the last question and answer when you open a record and go back, with a "Start again" button (#158).
- The README steps are also tested on macOS (#63), once a week.
- Tests for the researcher suggestions, the researcher and venue searches and the longest careers (#75).
- Tests for the chart axis ranges and year labels (#15).
- Tests for the record type labels and colors (#24).
- Tests for how the research board saves records (#48).
- The backend tests also run on Python 3.13 and 3.14 (#39).
- Topic keywords for compounds such as RoBERTa, hypergraph neural networks and visual SLAM.

### Changed

- The assistant's built-in answers show counts with thousands separators (#8).
- Topics are matched several times faster when the database is built.

### Fixed

- Topic keywords match only at the start of a word, so "Hilbert" no longer counts as "bert" and "empirical" no longer counts as "MPI" (#7).
- A paper that matches several keywords of one topic counts once for that topic.
- `scripts/build_momentum.py` updates the database set in `DBLP_DB_PATH`, and uses the same calculation as the main build (#14).
- A chart axis that does not start at zero gets a valid range when there are no values to show (#15).
- The Papers page accepts years from 1800 to 2100. Years after 2030 gave an error, and years before 1900 were ignored (#22).
- A researcher with the same number of papers in several topics has the same main topic in the list and on their profile (#23).
- A researcher whose titles match no topic has no main topic. Newly built databases said "Computer Science" (#28).
- Researcher careers and the venue heatmap include papers from after 2026. The topic timeline accepts later years too, but its data still ends in 2026 (#34).
- The backend tests no longer use a Groq key or a local Ollama model set up on your computer (#35).
- Venues with a comma in their name can be compared with a large venue (#36).
- Researchers with the same momentum score, and related topics with the same number of shared papers, keep the same order in every build (#47).
- Damaged research board data in the browser no longer breaks the page (#48).
- Two links in `/api/insights` open the overview instead of a missing page (#49).
- Screen readers can jump to the area with the site name, search and theme choice (#50).
- The browser tab no longer shows the title of the previous record while another one loads or when it does not exist (#57).
- Addresses that end with a slash, such as `/papers/`, open the right page (#60).
- Links to the Papers and Researchers pages with a page size or position that does not exist no longer show an error. Past the last result, a button leads back to the first page (#61).
- Topics of a paper with the same confidence score are always shown in the same order (#74).
- Links to the Network and Researchers pages with filter values that do not exist no longer show an error, and the menus show the value in use (#76).
- The keyboard focus stays in place when a researcher or venue is chosen or removed on the Papers page (#88).
- The venue growth table keeps its order and page when you go back or reload (#89).
- `/api/bridge` returns a shortest path between two researchers. It could return a longer one, or say that there is none. A search that has to read too much now stops with a message (#91).
- The assistant uses its built-in answers when the language model cannot be reached, and no longer marks an answer that could not be written as answered (#93).
- The Topics page keeps the chosen field and charts in the address, so they stay when you go back or share the link (#94).
- The Papers and Network pages say so when a year is not used because it is outside 1800 to 2100 (#95).
- A link to the page that is already open updates its filters and results (#116).
- One letter in the name field of the Researchers page shows a hint and keeps the list. It gave an error (#118).
- The researcher and venue filters on the Papers page show the name from DBLP, not the one in the address (#119).
- The API answers with a clear error when an offset is too large, and ignores topic ids it cannot read (#113).
- The API no longer warns about a deprecated shutdown function when it starts (#112).
- The venue growth table says when a link points past its last page, with a button to the first page (#134).
- The question field of the assistant keeps the keyboard focus, and a double-click on "Ask" no longer stops the question (#136).
- Links to the Papers page with a researcher, venue or topic id that cannot exist no longer show an error or a filter that is not used (#138).
- One letter in the search field of the Venues page shows a hint (#139).
- The page of a paper, researcher, venue or topic that does not exist says so and links to the list, without a "Try again" button (#142).
- The assistant finds names typed without their accents. When several names match, it lists them (#151).
- The assistant understands more questions about how many papers two people wrote together (#152).
- "Top 5 venues" lists five venues. The assistant's rankings always listed ten (#153).
- The assistant understands "Who worked with" and similar questions, and writes "1 shared publication" (#161).
- "Find in the network" finds people without typing the accents of their names (#164).
- The Network page says when a researcher in the link does not exist, without a "Try again" button (#155).
- The assistant answers how many papers were published in a year or are in the database. It took "were" for a name, and "total publications in 2010" ignored the year (#199).
- `/api/publications/search` answers one-letter searches with an error. It ignored them and returned every paper (#197).
- `/api/venues/heatmap` accepts venues with a comma in their name, with `venue` repeated for each one (#192).
- Without JavaScript, the page says that it needs it. It was empty (#196).
- The browser bar on phones follows the theme chosen in the menu, not only the device (#195).
- The record types on the Overview page are sorted by the name shown (#194).
- Screen readers announce the chart and table button correctly (#193), and whether a "Show all" list is open (#191).
- The assistant writes "1 publication" instead of "1 publications" in its counts (#217).
- The assistant counts conference papers or journal papers when a question asks for them. It gave the number of all papers (#214).
- The assistant understands decades, as in "Top venues in the 1990s" (#216).
- `/api/publications/search` answers with an error when the first year is after the last year. It returned no papers (#213).
- One letter in the title search of the Papers page shows a hint (#218).
- The venue growth chart and the topic charts have a name for screen readers (#215).
- The keyboard focus stays on the button in use when you change the page or order on the Papers and Researchers pages, and on the first and last page of every table (#224).
- Venues are found with the words in any order, and words in double quotes stay together (#222).
- Researcher names with accents are sorted next to their plain letter (#225).
- The assistant counts the papers of a researcher in one venue (#220) and the coauthors of a researcher (#221).
- The assistant understands "Show the coauthors of" and "List the coauthors of" (#223), and compares two names without the word "authors" or "venues" (#226).
- The first line of the assistant's rankings names the years they cover (#229).
- The assistant finds venues whose name ends with a period, such as "Proc. VLDB Endow.", when the name ends the question (#232).
- A year with fewer than four digits, such as "999", shows a message once you leave the field (#230).
- The team sizes on the Overview page say that they are shares of the papers with a listed author (#231).
- The search on the Overview page finds topics. In the search dialog, the other results still appear if the topics cannot be loaded (#233).
- Screen readers announce the number of search results, or that nothing was found (#234).
- The assistant understands "Papers shared by A and B" and "Shared papers of A and B" (#236).
- The people in a network, the venues found by a search and the venues by growth can be exported as CSV (#96).
- The assistant answers how many researchers and venues there are (#239).
- Pages print with dark text on white in every theme (#240).
- The assistant writes open year ranges in words, such as "from 2010 onward" (#241).
- The assistant lists the newest papers of a researcher (#242).
- The assistant counts the papers two researchers share in certain years (#243).
- The assistant understands "Largest venues" and "Most productive authors" (#248), and number words, as in "Top five venues" (#250).
- The assistant accepts the year before the venue, as in "How many papers in 2005 in VLDB?" (#252).
- A page number that does not exist stays in the field with a message about the pages you can use (#249).
- The keyboard focus stays on the button in use when you change the page or order of the venues by growth (#255).
- Text columns are sorted from A to Z on the first click (#257).
- When Escape closes the menu, the keyboard focus goes back to the Menu button (#256).
- The whole network is on the paper when you print it (#253). A researcher page leaves the network out until it has loaded (#251).
- Bars and the colored squares of the record types are printed (#254).
- The colored squares in the chart legends are printed (#275), and a heading stays on the same page as its content (#271).
- The assistant understands "How many papers by" (#272), "How many papers did VLDB publish per year?" (#273), and "Top 5 coauthors of" and "Closest coauthors of" (#277).
- The assistant accepts year ranges with a dash, as in "Top venues 2000-2005" (#274).
- The assistant answers which year had the most papers, for all of DBLP, a venue or a researcher (#276).
- The assistant answers which year had the fewest or least papers, counting only years with papers (#344).
- The assistant lists the researchers with the most papers in a venue, as in "Top authors in VLDB" (#278).
- The assistant lists the newest papers of a venue (#288) and says how many topics there are (#291).
- The assistant understands "Five venues with the most papers" (#289).
- The assistant accepts the year before the venue for the papers of a researcher (#292), and "How many papers does … have in VLDB?" (#295).
- The assistant understands "Who are the top authors in VLDB?" (#296), "5 closest coauthors of" (#298), "In which year were the most papers published?" (#297) and "How many papers were published per year?" (#299).
- The names of CSV files keep accents and other scripts (#302).
- "Top authors" is answered several times faster in the assistant when no summary table is used (#303).
- The assistant compares two researchers or venues in any years (#304), and lists the newest papers of a venue (#305) and the closest coauthors of a researcher (#307) in certain years.
- The assistant lists the first and the oldest papers of a researcher (#306), and the largest topics (#314).
- The assistant understands "How many papers were published each year?" (#313).
- The buttons and checkboxes of the Topics page are left out when you print it (#301).
- The assistant lists the main venues of a researcher, also in certain years (#324).
- The assistant understands "How many papers has … published in VLDB?" and "Papers by … in VLDB" (#325), and "How many papers does … have with …?" (#326).
- The assistant understands "Compare … with …" and "… vs …" (#328).
- The assistant lists the newest papers of a researcher in certain years (#329) and the first and oldest papers of a venue (#333).
- The assistant counts the researchers of a venue or of certain years (#330), the coauthors of a researcher in certain years (#331) and the venues of a researcher (#332).
- Tests for the text and the names of exported CSV files (#58).

To get the new and corrected topics in a database you already have, run `python scripts/build_sample.py`, or `python scripts/build_intelligence_tables.py` for a full one.

## 0.1.0 - 2026-12-24

First release.

### Added

- A sample database with 9,474 real DBLP records that builds in seconds, so you can try every page without the full download.
- Scripts that build the full database from `dblp.xml`.
- A rebuilt dashboard with one search box for papers, researchers and venues, and a dark theme.
- Questions about a year or a range of years in the assistant, and trends for one venue, author or year.
- Built-in answers when no language model is set up or its daily limit is reached.
- Tests for the backend, the dashboard build and the README steps, run on GitHub for every change.
- The MIT license, a contributing guide and a security policy.

### Changed

- The project is now called DBLP Explorer.
- Needs Python 3.11 or newer and Node.js 20.19+ or 22.12+. Runs on DuckDB 2, React 19, Vite 8 and TypeScript 7.
- Yearly charts end at the last complete year, and venue growth needs enough earlier papers to mean something.
- Exports are limited to 500 papers, and an abstract is shown only when it belongs to the same paper.

### Removed

- Citations, h-index, institutions, forecasts and external records. DBLP does not contain them, and the earlier values were invented.

### Fixed

- Authors are listed in their published order.
- Links between coauthors were missing from the network.
- Betweenness centrality was twice as high as it should be.
- Titles containing markup were cut short.
- The assistant page stayed empty when no model was available.
- Questions such as "How many papers did VLDB publish?" looked for a person and found nothing.

### Security

- SQL written by the language model is checked before it runs. It can read six DBLP tables and no files.
- Updated packages with known vulnerabilities.
