const resume = {
    about: `
        <p>I’m a software developer at IBM working on Maximo. I graduated from Colgate University in December 2025 with a B.A. in Computer Science and minors in Mathematics and Economics.</p>
        <strong>Experience:</strong>
        <ul>
            <li>Software Developer at <i>IBM</i></li>
            <li>Contract Software Engineer at <i>CTVBuyer</i></li>
            <li>Contract Software Engineer at <i>Clozure</i></li>
            <li>Research and Teaching Assistant at <i>Colgate University</i></li>
            <li>Research Assistant at <i>Colgate University</i></li>
            <li>Software Engineering Intern at <i>Ohana</i></li>
            <li>Audio Engineer Intern at <i>Moonlight Mile Recording</i></li>
            <li>Digital Music Production Instructor at <i>Blair Academy</i></li>
        </ul>
        <strong>Personal Projects:</strong>
        <ul>
            <li>LightOS Weather Tool</li>
            <li>AI Reading App</li>
            <li>Classifying Mathematical Information with LLMs</li>
            <li>E-Ink Monitor Compatible Linux Interface</li>
            <li>Sway Screen Time Application</li>
            <li>Breadboard guitar distortion effect</li>
        </ul>
    `,
    experience: [
        {
            name: "IBM",
            url: "https://www.ibm.com/",
            role: "Software Developer",
            date: "July 2026–Present",
            icon: "search",
            story: 'A question about <a href="https://www.ibm.com/products/maximo">Maximo</a> can have half its answer in a Jira ticket and the other half in a Java file. I’m building the Maximo Code Context Engine so <a href="https://bob.ibm.com/">IBM Bob</a> can find both.',
            notes: [
                "I use Elasticsearch and Model Context Protocol (MCP) tools to bring product knowledge from GitHub, Jira and Java source files into coding agents.",
                "I led a Python upgrade across more than 200 repositories, including a move from pip to uv. One repository’s CI/CD pipeline built 100× faster.",
                "With 48 hours to meet a FIPS 140-3 deadline, I led the Java cryptography migration for Maximo Core and coordinated delivery across teams to prevent outages.",
                "I built Jira dashboards with JQL for sprint planning and performance tracking. I also wrote questions and conducted technical interviews for the Spring 2027 software engineering co-op program.",
            ],
        },
        {
            name: "CTVBuyer",
            url: "https://ctvbuyer.com/",
            role: "Software Engineer (Contract)",
            date: "January–June 2026",
            icon: "tv",
            story: 'I worked on both sides of a TV ad sale. I designed and built a marketplace used by more than ten <a href="https://ctvbuyer.com/publisher/">TV stations</a> and a dashboard where executives could analyze over $75 million in ad spending.',
            notes: [
                "I took the marketplace from Figma designs to a working React and TypeScript application.",
                "With more than a billion bid requests a day, I used Datadog APM to identify slow PostgreSQL queries in Supabase and cut query times in half.",
                "I introduced Linear for planning, automated code reviews with Claude Code and cut CI/CD build times by 40%.",
            ],
        },
        {
            name: "Clozure",
            url: "https://www.getclozure.com/",
            role: "Software Engineer (Contract)",
            date: "December 2025–May 2026",
            icon: "leaf",
            story: 'Our seven-person team shipped mobile and web versions of <a href="https://www.getclozure.com/pages/how-it-works">a tool for end-of-life planning</a>. My work spanned the screens people used and the way we stored their private information.',
            notes: [
                "We built the mobile and web MVP with Flutter and Dart. I designed the Firestore data models and used AES-256 encryption to handle protected health information.",
                "I automated the processing of over 2,000 records in Odoo, saving ten hours of manual entry each week.",
            ],
        },
        {
            name: "Colgate University",
            url: "https://www.colgate.edu/academics/research-scholarship/scholar-communities/ous-scholars",
            role: "Research and Teaching Assistant",
            icon: "book",
            story: 'I led study sessions for twelve first-year students in the Undergraduate Scholars Program. The course was <i>The History of Mathematics</i>, and I was also helping write its textbook.',
            notes: [
                "I worked with students from different technical backgrounds to make the mathematical concepts more approachable.",
                "I researched material for the textbook and helped prepare the first draft in LaTeX.",
            ],
        },
        {
            name: "Colgate University",
            url: "https://www.colgate.edu/academics/departments-programs/department-mathematics",
            role: "Research Assistant",
            icon: "graph",
            story: 'In our computational algebraic geometry group, I wrote programs to look for patterns in bipartite graphs. You can see the diagrams in <a href="https://www.colgate.edu/sites/default/files/2024-12/CU%20Research%20Directory%20120924.pdf#page=120">our research abstract (PDF, p. 120)</a>.',
            notes: [
                "I used Python and Macaulay2 to study the polynomials for the Hilbert series of special monomial sets.",
                "I presented our findings at the NASC fall poster session and Colgate’s summer research poster symposium.",
            ],
        },
        {
            name: "Ohana",
            url: "https://liveohana.ai/",
            role: "Software Engineering Intern",
            icon: "home",
            story: 'How do you know who’s on the other side of a sublet listing? I led frontend development at Ohana and added <a href="https://stripe.com/identity">identity verification</a> to help prevent scams.',
            notes: [
                "I worked with the co-founders to design pages in Figma and build them with JavaScript, TypeScript, HTML and CSS for more than 50,000 monthly users.",
                'I integrated Stripe’s API and contributed to the fundraising strategy behind <a href="https://liveohana.ai/blog/ohana-neo">Ohana’s $625,000 pre-seed investment from Neo</a>.',
            ],
        },
        {
            name: "Moonlight Mile Recording",
            role: "Audio Engineer Intern",
            icon: "tape",
            story: "I helped eight teams mix and master new music. In the studio, my job also meant keeping sessions moving as we switched between instruments and software.",
            notes: [
                "I managed and programmed hardware and software synthesizers for tracks that went on to be released.",
            ],
        },
        {
            name: "Blair Academy",
            url: "https://www.blair.edu/academics/academic-departments/performing-arts",
            role: "Digital Music Production Instructor",
            icon: "keys",
            story: 'I taught 22 students how to take an idea from music theory and turn it into an electronic track in <a href="https://www.apple.com/logic-pro/">Logic Pro X</a>. Three of them went on to study digital music at university.',
            notes: [
                "I designed and taught the production curriculum for eight hours of class each week.",
            ],
        },
    ],
    projects: [
        {
            name: "LightOS Weather Tool",
            date: "January 2026",
            art: "weather",
            url: "https://github.com/ethanrackleff/lightWeather",
            story: "I built a weather app for the Light Phone III. The current conditions fit on one small screen, with hourly and daily forecasts one tap away.",
            notes: [
                "I built the interface in React Native and used persistent storage to remember places between visits.",
                "The app uses Google’s REST APIs for location autocomplete, geocoding and weather data.",
            ],
        },
        {
            name: "AI Reading App",
            date: "November 2025",
            art: "reader",
            url: "https://github.com/ethanrackleff/gateHack",
            story: "A bookmark tells you where you stopped. It doesn’t tell you what was happening. Our reader builds a short recap from the pages you’ve read so far.",
            notes: [
                "We built the mobile prototype in 24 hours at GateHacks 2025 and tied for first among 55 students.",
                "I designed it in Figma and built it with React and TypeScript. We used OpenAI’s API to generate chapter summaries and scenes from prompts.",
            ],
        },
        {
            name: "Sway Screen Time",
            art: "sway",
            url: "https://github.com/ethanrackleff/SwayScreenTime",
            story: "I wanted to see where my time went on Linux without opening another dashboard. This terminal app follows the focused window in Sway, shows usage by day or week and lets me set limits.",
            notes: [
                "I built the interface with ncurses and stored application usage in SQLite. Sway is a window manager for Wayland.",
                "A separate thread monitors focus changes through swaymsg IPC, keeping the interface responsive. The app closes blocked programs when they reach their limits.",
            ],
        },
        {
            name: "Arch Linux for E Ink",
            art: "eink",
            url: "https://github.com/ethanrackleff/lifefiles",
            story: "On an E Ink monitor, a full-screen refresh interrupts whatever you’re reading. I built a grayscale setup for my laptop that cut those refreshes by 60%.",
            notes: [
                "I used Bash scripts to switch the desktop and editor color schemes together. The configuration was designed to reduce eye strain and distractions.",
            ],
        },
        {
            name: "Classifying mathematical theorems",
            art: "theorems",
            url: "https://github.com/ethanrackleff/Classifying_Mathematical_Information_with_LLMs",
            story: "Could a language model tell which branch of mathematics a theorem belongs to? We tested nine categories and improved classification accuracy from 60% to 92%.",
            notes: [
                "I fine-tuned DistilBERT and DistilGPT2 in Jupyter Notebook using Python and PyTorch.",
                "I presented the results in a research poster and paper at a Colgate University natural language processing conference.",
            ],
        },
        {
            name: "Guitar distortion circuit",
            date: "Colgate · COSC 255",
            art: "circuit",
            url: "https://github.com/colgate-cosc255-fall25/assign2-ethan-and-erik",
            private: true,
            story: "Turning one knob on our breadboard changed both the volume and the amount of distortion. My lab partner and I wanted a warmer guitar sound without a big jump in volume.",
            notes: [
                "We built the circuit for Analog Music Effects in Colgate’s COSC 255 course. We used an op-amp and high-pass and low-pass filters to shape the signal.",
            ],
        },
    ],
    skills: `
        <ul>
            <li>Languages
                <ul>
                    <li>Python (Intermediate)</li>
                    <li>JavaScript (Intermediate)</li>
                    <li>HTML/CSS (Intermediate)</li>
                    <li>C/C++ (Advanced)</li>
                    <li>Java (Intermediate)</li>
                    <li>Lua (Beginner)</li>
                    <li>Kotlin (Beginner)</li>
                    <li>TypeScript</li>
                    <li>Dart</li>
                    <li>Bash</li>
                </ul>
            </li>
            <li>Tools
                <ul>
                    <li>Git</li>
                    <li>Linux</li>
                    <li>Vim</li>
                    <li>SQL</li>
                    <li>PostgreSQL</li>
                    <li>SQLite</li>
                    <li>Figma</li>
                    <li>Jupyter Notebook</li>
                    <li>Agile development</li>
                    <li>Docker, Kubernetes, CI/CD, uv</li>
                    <li>GitHub, Jira, JQL, Linear, Datadog APM, Odoo</li>
                </ul>
            </li>
            <li>Web, mobile, and data
                <ul>
                    <li>React, React Native, Node.js, Flask, Flutter, Expo SDK, Vite</li>
                    <li>REST APIs, Stripe API</li>
                    <li>NoSQL, Firestore, Supabase, Elasticsearch</li>
                </ul>
            </li>
            <li>AI and ML
                <ul>
                    <li>Model Context Protocol (MCP), retrieval-augmented generation (RAG)</li>
                    <li>PyTorch, LangChain, Ollama, OpenAI API</li>
                    <li>Claude Code, IBM Bob, Codex</li>
                </ul>
            </li>
            <li>Systems and other tools
                <ul>
                    <li>Multithreading, inter-process communication (IPC), ncurses, Sway and Wayland</li>
                    <li>LaTeX, Macaulay2, Logic Pro X</li>
                </ul>
            </li>
        </ul>
    `,
    activities: `
        <ul>
            <li><strong>Unlauncher</strong> - <i>Open Source Contributor</i>
                <ul>
                    <li>Contributing user-requested accessibility improvements to an open-source Android launcher I use daily.</li>
                    <li>Built three font-size presets in Kotlin for users with low vision, saved user preferences, and added tests for the preferences and settings dialog. Submitted the changes as <a href="https://github.com/jkuester/unlauncher/pull/297">Unlauncher pull request #297</a>.</li>
                </ul>
            </li>
            <li><strong>Alternative Technology Club</strong> - <i>Founder and President</i> (September–December 2025)
                <ul>
                    <li>Taught 30+ Colgate students to customize Android devices, rebuild Android environments, and flash custom ROMs.</li>
                </ul>
            </li>
            <li><strong>Hamilton Central School Coding Club</strong> - <i>Volunteer Instructor</i> (January–December 2025)
                <ul>
                    <li>Taught fourth-grade students coding fundamentals using Scratch and Edison robots.</li>
                </ul>
            </li>
        </ul>
    `,
    interests: `
        <p>When I'm not coding, you can find me hiking, long-distance running, biking, or exploring philosophy and meditation.</p>
        <p>I’m also into bouldering and reading technosociology. I’m interested in how we can make everyday interfaces feel more humane, from the way a screen catches the light to the moment it lets us put it down.</p>
    `,
};
