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
    experience: `
        <ul>
            <li><strong>Software Developer</strong> at <i>IBM</i> (July 2026–Present)
                <ul>
                    <li>Developing the Maximo Code Context Engine for IBM Bob, using Elasticsearch and Model Context Protocol (MCP) tools to make product knowledge from GitHub, Jira, and Java source files available to coding agents.</li>
                    <li>Led Python modernization across 200+ repositories, including a migration from pip to uv. One repository’s CI/CD pipeline built 100× faster.</li>
                    <li>Led the Java cryptography migration for Maximo Core and coordinated delivery across teams to prevent service outages under a 48-hour FIPS 140-3 deadline.</li>
                    <li>Built Jira dashboards with JQL for sprint planning and performance tracking. Wrote questions and conducted technical interviews for the Spring 2027 software engineering co-op program.</li>
                </ul>
            </li>
            <li><strong>Software Engineer (Contract)</strong> at <i>CTVBuyer</i> (January–June 2026)
                <ul>
                    <li>Designed and built an executive dashboard to analyze $75M+ in ad spend.</li>
                    <li>Designed an advertising marketplace in Figma and built it with React and TypeScript. It’s now used by 10+ TV stations.</li>
                    <li>Used Datadog APM to cut PostgreSQL query times by 50% in Supabase for a workload of 1 billion+ daily bid requests.</li>
                    <li>Introduced Linear for project planning, automated code reviews with Claude Code, and cut CI/CD build times by 40%.</li>
                </ul>
            </li>
            <li><strong>Software Engineer (Contract)</strong> at <i>Clozure</i> (December 2025–May 2026)
                <ul>
                    <li>Shipped a Flutter and Dart mobile and web MVP for end-of-life services with a seven-person product team.</li>
                    <li>Designed Firestore data models and used AES-256 encryption to handle protected health information.</li>
                    <li>Automated processing for 2,000+ records in Odoo, eliminating 10 hours of manual data entry per week.</li>
                </ul>
            </li>
            <li><strong>Research and Teaching Assistant</strong> at <i>Colgate University, Office of Undergraduate Scholars</i>
                <ul>
                    <li>Led study sessions for 12 freshmen in the Undergraduate Scholars Program for The History of Mathematics</li>
                    <li>Improved the accessibility of complex concepts for students with various technical backgrounds</li>
                    <li>Researched and assisted in writing the rough draft for the course textbook using LaTeX</li>
                </ul>
            </li>
            <li><strong>Research Assistant</strong> at <i>Colgate University</i>
                <ul>
                    <li>Collaborated with a research team to solve complex problems in Computational Algebraic Geometry</li>
                    <li>Programmed pattern identifying algorithms for bipartite graphs using Python and Macaulay2</li>
                    <li>Presented findings at NASC Fall poster session and Colgate's summer research poster symposium</li>
                </ul>
            </li>
            <li><strong>Software Engineering Intern</strong> at <i>Ohana</i>
                <ul>
                    <li>Led frontend development and worked alongside the co-founders for Ohana, an online marketplace.</li>
                    <li>Designed in Figma and developed pages with JavaScript, TypeScript, HTML, and CSS for a marketplace serving 50,000+ monthly users.</li>
                    <li>Implemented identity verification via Stripe’s API to reduce scams and fraudulent listings.</li>
                    <li>Contributed to fundraising strategy that secured $625K in pre-seed funding from Neo.</li>
                </ul>
            </li>
            <li><strong>Audio Engineer Intern</strong> at <i>Moonlight Mile Recording</i>
                <ul>
                    <li>Worked alongside 8 diverse teams to mix and master new music whilst streamlining the recording process</li>
                    <li>Managed and programmed software and hardware synthesizers incorporated into released recordings</li>
                </ul>
            </li>
            <li><strong>Digital Music Production Instructor</strong> at <i>Blair Academy</i>
                <ul>
                    <li>Taught 22 students music theory and how to use Logic Pro X to make professional-quality electronic music</li>
                    <li>Designed a curriculum that ran 8 hours a week, inspiring 3 students to pursue digital music in university</li>
                </ul>
            </li>
        </ul>
    `,
    projects: `
        <ul>
            <li><strong>LightOS Weather Tool</strong> (January 2026)
                <ul>
                    <li>Built a React Native weather app for Light Phone with persistent storage, location search autocomplete, and geocoding through Google’s REST APIs.</li>
                </ul>
            </li>
            <li><strong>AI Reading App</strong> (November 2025)
                <ul>
                    <li>Tied for first among 55 students at GateHacks 2025 with a mobile reading prototype built in 24 hours.</li>
                    <li>Designed the experience in Figma and built it with React and TypeScript, using OpenAI’s API to generate chapter summaries and scenes from prompts.</li>
                </ul>
            </li>
            <li><strong>Screen Time Application for Sway Window Manager</strong>
                <ul>
                    <li>Engineered a Terminal User Interface application using ncurses for the Wayland window manager, Sway, that tracks and manages application usage to minimize digital distraction</li>
                    <li>Tracks app usage with SQLite and visualizes weekly/daily data with configurable time limits and blocking features</li>
                    <li>Utilized multithreading to asynchronously monitor app focus changes via swaymsg IPC while maintaining responsive UI and automatically closing blocked applications when limits exceeded</li>
                </ul>
            </li>
            <li><strong>E-ink Accessibility Configuration for Arch Linux</strong>
                <ul>
                    <li>Developed a grayscale laptop interface for E Ink displays to reduce eye strain and distractions, reducing full-screen refresh frequency by 60%.</li>
                    <li>Automated color scheme switching with Bash and shell scripting across the editor and desktop.</li>
                </ul>
            </li>
            <li><strong>Classifying Mathematical Information with LLMs</strong>
                <ul>
                    <li>Fine-tuned DistilBERT and DistilGPT2 with Python, PyTorch, and Jupyter Notebook to classify mathematical theorems across nine categories, improving accuracy from 60% to 92%.</li>
                    <li>Presented findings in a research poster and paper at a Colgate University NLP conference.</li>
                </ul>
            </li>
            <li><strong>Guitar Distortion/Saturation Circuit</strong>
                <ul>
                    <li>Designed and built custom guitar effect on a  breadboard using op-amps and high/low pass filters</li>
                    <li>Applied understanding of DC/AC current and signal processing principles to create functional distortion effect</li>
                </ul>
            </li>
        </ul>
    `,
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
