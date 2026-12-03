            //To-do: implement gui, experience
            const COMMANDS = ["help", "about", "experience", "projects", "skills", "clear", "theme", "activities", "interests"];
            const themes = new Map();
            themes.set("matrix", ["#000", "#b7ffb7", "#7ccc7c","22ff88", "#00ff99", "#b7ffb7"]);
            themes.set("eink", ["#fff", "#000", "#ccc", "#000", "#000", "#000"]);
            themes.set("softWhite", ["#f9f6f1", "#211e1c", "211e1c", "#f9f6f1", "#211e1c", "#f9f6f1"]);
            const screen = document.getElementById("screen");
            const term = document.getElementById("term");
            const supportsBlockCaret = CSS.supports("caret-shape", "block");

            const bootMessage = ["Welcome to my portfolio", 
                "My name is Ethan Rackleff", 
                "type help"]

            let id = 0

            //Prints to terminal. 
            //Takes a string of arrays
            //if end=true, string is printed at the bottom of the terminal
            //if end=false, string is printed at the top
            function print(arr, end=true) {
                for (const l of arr) {
                    id++; 
                    const cmdPrompt = document.createElement("div");
                    cmdPrompt.className = "cmdPrompt";
                    cmdPrompt.innerHTML = "$";
                    const text = document.createElement("div");
                    text.className = "text";
                    text.innerHTML = l;
                    const line = document.createElement("div");
                    line.className = "line";
                    line.appendChild(cmdPrompt);
                    line.appendChild(text); 
                    line.id = `${id}`;
                    if (end) {
                        term.appendChild(line);
                    }
                    else {
                        term.insertBefore(line, firstCmd);
                    }
                }
            }
            //Prints Introduction Message
            function boot(arr) { 
               print(arr);
               newInput(); 
            }
            
            function newInput(prev) {
                if (prev) {
                    prev.blur();
                    prev.disabled = true;
                }
                id++; 
                const cmdPrompt = document.createElement("div");
                cmdPrompt.className = "cmdPrompt";
                cmdPrompt.textContent = "$";
                const cmd = document.createElement("input");
                cmd.className = "cmd";
                const line = document.createElement("div");
                line.className = "line";
                line.append(cmdPrompt, supportsBlockCaret ? cmd : wrapInputWithBlockCaret(cmd));
                line.id = `${id}`;
                term.appendChild(line);
                cmd.focus();
                cmd.addEventListener("keydown", (event) => {
                    if (event.key === "Enter") {
                        runCommand(cmd);
                    }
                });
            }

            function wrapInputWithBlockCaret(cmd) {
                const entry = document.createElement("div");
                entry.className = "command-entry";
                const caret = document.createElement("span");
                caret.className = "command-caret";
                caret.setAttribute("aria-hidden", "true");
                entry.append(cmd, caret);

                function updateCaret() {
                    caret.hidden = cmd.selectionStart !== cmd.selectionEnd;
                    caret.textContent = cmd.value.slice(0, cmd.selectionStart);
                    caret.style.left = `${-cmd.scrollLeft}px`;
                }

                for (const event of ["focus", "input", "selectionchange", "scroll"]) {
                    cmd.addEventListener(event, updateCaret);
                }

                return entry;
            }

            function setTheme(cmd) {
                //After theme, a space must follow
                //e.g. theme set matrix
                if (!(cmd[0] === " ")) {
                    print(["theme: no operation specified (type theme help for help)"]);
                    return;
                }
                //Remove space from front
                cmd = cmd.slice(1);
                //
                if (cmd.startsWith("set")) {
                    if (cmd.length <= 3) {
                        print([`theme set: no given theme (type theme list to see available themes)`]);
                    }
                    else {
                        let theme = cmd.slice(4);
                        if (themes.has(theme)) {
                            document.documentElement.style.setProperty("--bg", themes.get(theme)[0]);
                            document.documentElement.style.setProperty("--text", themes.get(theme)[1]);
                            document.documentElement.style.setProperty("--accent", themes.get(theme)[2]);
                            document.documentElement.style.setProperty("--prompt", themes.get(theme)[3]);
                            document.documentElement.style.setProperty("--cursor", themes.get(theme)[4]);
                            document.documentElement.style.setProperty("--shadow", themes.get(theme)[5]);
                            document.documentElement.dataset.theme = theme;
                        }
                        else {
                            print([`theme set: ${theme} not a valid theme (type theme list to see available themese`]);                  
                        }
                    }
                }
                else if (cmd === "list") {
                    let list = "These are the available themes:";
                    list = list + `<ul>`;
                    for (const [key] of themes) {
                        list = list + `<li>${key}</li>`;
                    }
                    list = list + `</ul>`;
                    print([list]);
                }
                else if (cmd === "help") {
                    print(["usage: theme <operation> [...] <br> operations: <ul><li>theme help</li> <li>theme set [options]</li> <li>theme list</li> </ul>"]); 
                }
                else {
                    print([`theme: ${cmd} not valid (type theme help for help)`]);
                }
            }

            function help() {
                let output = `My portfolio is meant to emulate a terminal, a way in which many people interact with their computer. Instead of clicking icons to make stuff happen, you type text to make stuff happen. Here are some of the commands you can try typing:`;
                output = output + `<ul>`;
                    for (const c of COMMANDS){
                        output = output + `<li>${c}</li>`
                    }
                output = output + `</ul>`;
                print([output]);
            }

            function about() {
                print(["I’m a software developer at IBM working on Maximo. I graduated from Colgate University in December 2025 with a B.A. in Computer Science and minors in Mathematics and Economics.",
                    "<strong>Experience:</strong>", 
                    "<ul><li>Software Developer at <i>IBM</i></li><li>Contract Software Engineer at <i>CTVBuyer</i></li><li>Contract Software Engineer at <i>Clozure</i></li><li>Research and Teaching Assistant at <i>Colgate University</i></li><li>Research Assistant at <i>Colgate University</i></li><li>Software Engineering Intern at <i>Ohana</i></li><li>Audio Engineer Intern at <i>Moonlight Mile Recording</i></li><li>Digital Music Production Instructor at <i>Blair Academy</i></li></ul>",
                    "<strong>Personal Projects:</strong>",
               "<ul><li>LightOS Weather Tool</li><li>AI Reading App</li><li>Classifying Mathematical Information with LLMs</li><li>E-Ink Monitor Compatible Linux Interface</li><li>Sway Screen Time Application</li><li>Breadboard guitar distortion effect</li></ul>"]);
            }
            function experience() {
                //header
                let output = "<strong>Experience:</strong>";
                //Start of experience list
                output += "<ul>";
                output += "<li><strong>Software Developer</strong> at <i>IBM</i> (July 2026–Present)<ul>"
                    + "<li>Developing the Maximo Code Context Engine for IBM Bob, using Elasticsearch and Model Context Protocol (MCP) tools to make product knowledge from GitHub, Jira, and Java source files available to coding agents.</li>"
                    + "<li>Led Python modernization across 200+ repositories, including a migration from pip to uv. One repository’s CI/CD pipeline built 100× faster.</li>"
                    + "<li>Led the Java cryptography migration for Maximo Core and coordinated delivery across teams to prevent service outages under a 48-hour FIPS 140-3 deadline.</li>"
                    + "<li>Built Jira dashboards with JQL for sprint planning and performance tracking. Wrote questions and conducted technical interviews for the Spring 2027 software engineering co-op program.</li></ul></li>";
                output += "<li><strong>Software Engineer (Contract)</strong> at <i>CTVBuyer</i> (January–June 2026)<ul>"
                    + "<li>Designed and built an executive dashboard to analyze $75M+ in ad spend.</li>"
                    + "<li>Designed an advertising marketplace in Figma and built it with React and TypeScript. It’s now used by 10+ TV stations.</li>"
                    + "<li>Used Datadog APM to cut PostgreSQL query times by 50% in Supabase for a workload of 1 billion+ daily bid requests.</li>"
                    + "<li>Introduced Linear for project planning, automated code reviews with Claude Code, and cut CI/CD build times by 40%.</li></ul></li>";
                output += "<li><strong>Software Engineer (Contract)</strong> at <i>Clozure</i> (December 2025–May 2026)<ul>"
                    + "<li>Shipped a Flutter and Dart mobile and web MVP for end-of-life services with a seven-person product team.</li>"
                    + "<li>Designed Firestore data models and used AES-256 encryption to handle protected health information.</li>"
                    + "<li>Automated processing for 2,000+ records in Odoo, eliminating 10 hours of manual data entry per week.</li></ul></li>";
                //experience 1
                output += "<li><strong>Research and Teaching Assistant</strong> at <i>Colgate University, Office of Undergraduate Scholars</i>";
                //bullets about experience 1 
                output += "<ul><li>Led study sessions for 12 freshmen in the Undergraduate Scholars Program for The History of Mathematics</li><li>Improved the accessibility of complex concepts for students with various technical backgrounds</li><li>Researched and assisted in writing the rough draft for the course textbook using LaTeX</li></ul>";
                //experience 2
                output += "</li><li><strong>Research Assistant</strong> at <i>Colgate University</i>";
                //bullets about experience 2
                output += "<ul><li>Collaborated with a research team to solve complex problems in Computational Algebraic Geometry</li><li>Programmed pattern identifying algorithms for bipartite graphs using Python and Macaulay2</li><li>Presented findings at NASC Fall poster session and Colgate's summer research poster symposium</li></ul>";
                //experience 3
                output += "</li><li><strong>Software Engineering Intern</strong> at <i>Ohana</i>";
                //bullets about experience 3
                output += "<ul><li>Led frontend development and worked alongside the co-founders for Ohana, an online marketplace.</li><li>Designed in Figma and developed pages with JavaScript, TypeScript, HTML, and CSS for a marketplace serving 50,000+ monthly users.</li><li>Implemented identity verification via Stripe’s API to reduce scams and fraudulent listings.</li><li>Contributed to fundraising strategy that secured $625K in pre-seed funding from Neo.</li></ul>";
                //experience 4
                output += "</li><li><strong>Audio Engineer Intern</strong> at <i>Moonlight Mile Recording</i>";
                //bullets about experience 4
                output += "<ul><li>Worked alongside 8 diverse teams to mix and master new music whilst streamlining the recording process</li><li>Managed and programmed software and hardware synthesizers incorporated into released recordings</li></ul>";
                //experience 5
                output += "</li><li><strong>Digital Music Production Instructor</strong> at <i>Blair Academy</i>";
                //bullets about experience 5
                output += "<ul><li>Taught 22 students music theory and how to use Logic Pro X to make professional-quality electronic music</li><li>Designed a curriculum that ran 8 hours a week, inspiring 3 students to pursue digital music in university</li></ul>";
                //end of experience list
                output += "</ul>";
                print([output]);
               }


            function involvementAndActivities() {
                let output = "<strong>Involvement and Activities</strong>";
                output += "<ul>";
                output += "<li><strong>Unlauncher</strong> - <i>Open Source Contributor</i>";
                output += "<ul><li>Contributing user-requested accessibility improvements to an open-source Android launcher I use daily.</li>"
                    + "<li>Built three font-size presets in Kotlin for users with low vision, saved user preferences, and added tests for the preferences and settings dialog. Submitted the changes as <a href=\"https://github.com/jkuester/unlauncher/pull/297\">Unlauncher pull request #297</a>.</li></ul></li>";
                output += "<li><strong>Alternative Technology Club</strong> - <i>Founder and President</i> (September–December 2025)"
                    + "<ul><li>Taught 30+ Colgate students to customize Android devices, rebuild Android environments, and flash custom ROMs.</li></ul></li>";
                output += "<li><strong>Hamilton Central School Coding Club</strong> - <i>Volunteer Instructor</i> (January–December 2025)"
                    + "<ul><li>Taught fourth-grade students coding fundamentals using Scratch and Edison robots.</li></ul></li>";
                output += "</ul>";
                print([output]);
            }

            function projects() {
                //header
                let output = "<strong>Personal Projects:</strong>";
                //Start of projects list
                output += "<ul>";
                output += "<li><strong>LightOS Weather Tool</strong> (January 2026)"
                    + "<ul><li>Built a React Native weather app for Light Phone with persistent storage, location search autocomplete, and geocoding through Google’s REST APIs.</li></ul></li>";
                output += "<li><strong>AI Reading App</strong> (November 2025)"
                    + "<ul><li>Tied for first among 55 students at GateHacks 2025 with a mobile reading prototype built in 24 hours.</li>"
                    + "<li>Designed the experience in Figma and built it with React and TypeScript, using OpenAI’s API to generate chapter summaries and scenes from prompts.</li></ul></li>";
                //project 1
                output += "<li><strong>Screen Time Application for Sway Window Manager</strong>";
                //bullets about project 1
                output += "<ul><li>Engineered a Terminal User Interface application using ncurses for the Wayland window manager, Sway, that tracks and manages application usage to minimize digital distraction</li><li>Tracks app usage with SQLite and visualizes weekly/daily data with configurable time limits and blocking features</li><li>Utilized multithreading to asynchronously monitor app focus changes via swaymsg IPC while maintaining responsive UI and automatically closing blocked applications when limits exceeded</li></ul>";
                //project 2
                output += "<li><strong>E-ink Accessibility Configuration for Arch Linux</strong>";
                //bullets about project 2
                output += "<ul><li>Developed a grayscale laptop interface for E Ink displays to reduce eye strain and distractions, reducing full-screen refresh frequency by 60%.</li><li>Automated color scheme switching with Bash and shell scripting across the editor and desktop.</li></ul>";
                //project 3
                output += "<li><strong>Classifying Mathematical Information with LLMs</strong>";
                //bullets about project 3
                output += "<ul><li>Fine-tuned DistilBERT and DistilGPT2 with Python, PyTorch, and Jupyter Notebook to classify mathematical theorems across nine categories, improving accuracy from 60% to 92%.</li><li>Presented findings in a research poster and paper at a Colgate University NLP conference.</li></ul>";
                //project 4
                output += "</li><li><strong>Guitar Distortion/Saturation Circuit</strong>";
                //bullets about project 4
                output += "<ul><li>Designed and built custom guitar effect on a  breadboard using op-amps and high/low pass filters</li><li>Applied understanding of DC/AC current and signal processing principles to create functional distortion effect</li></ul>";
                //end of projects list
                output += "</ul>"
                print([output]);
               }

                function skills() {
                //header
                let output = "<strong>Skills:</strong>";
                //Start of skills list
                output += "<ul>";
                //Languages
                output += "<li>Languages";
                //List of languages
                    output += "<ul><li>Python (Intermediate)</li><li>JavaScript (Intermediate)</li><li>HTML/CSS (Intermediate)</li><li>C/C++ (Advanced)</li><li>Java (Intermediate)</li><li>Lua (Beginner)</li><li>Kotlin (Beginner)</li><li>TypeScript</li><li>Dart</li><li>Bash</li></ul>";
                //Tools
                output += "</li><li>Tools";
                //List of tools
                    output += "<ul><li>Git</li><li>Linux</li><li>Vim</li><li>SQL</li><li>PostgreSQL</li><li>SQLite</li><li>Figma</li><li>Jupyter Notebook</li><li>Agile development</li>"
                        + "<li>Docker, Kubernetes, CI/CD, uv</li><li>GitHub, Jira, JQL, Linear, Datadog APM, Odoo</li></ul></li>";
                output += "<li>Web, mobile, and data<ul><li>React, React Native, Node.js, Flask, Flutter, Expo SDK, Vite</li><li>REST APIs, Stripe API</li><li>NoSQL, Firestore, Supabase, Elasticsearch</li></ul></li>";
                output += "<li>AI and ML<ul><li>Model Context Protocol (MCP), retrieval-augmented generation (RAG)</li><li>PyTorch, LangChain, Ollama, OpenAI API</li><li>Claude Code, IBM Bob, Codex</li></ul></li>";
                output += "<li>Systems and other tools<ul><li>Multithreading, inter-process communication (IPC), ncurses, Sway and Wayland</li><li>LaTeX, Macaulay2, Logic Pro X</li></ul></li>";
                //end of skills list
                output += "</ul>"
                print([output]);
               }

                function interests() {
                    let output = "When I'm not coding, you can find me hiking, long-distance running, biking, or exploring philosophy and meditation.";
                    print([output]);
                }

            function clear() {
                for (let i = 1; i <= id; i++) {
                    let elem = document.getElementById(`${i}`);
                    elem.remove();
                }
                id = 0;
            }
            
            
            function gui() {
                const screen = document.getElementById("screen");
                screen.remove();
                const desktop = document.createElement("div");
                const folders = ["projects", "experience"];
                desktop.className = "desktop";
                desktop.id = "desktop";
                document.body.appendChild(desktop);
                for (const f of folders){
                    const folder = document.createElement("button");
                    folder.id = f;
                    folder.className = "folder";
                    const svg = document.createElement("svg");
                    const img = document.createElement("img");
                    img.href = "folder-alt-svgrepo-com.svg";
                    svg.appendChild(img);
                    const name = document.createElement("h3");
                    name.innerHTML = `${f}`; 
                    name.className = "folderTitle";
                    
                    desktop.appendChild(folder);
                    folder.appendChild(img);
                    folder.appendChild(name);


                }
            }

            function runCommand(cmd) {
                errorMsg = [`${cmd.value}: command not found`];
                //Allow white space at end and begin'ning of command
                let cmdText = cmd.value.trim();

                if (cmdText == "help") {
                    help();    
                }
                else if (cmdText.startsWith("theme")) {
                    //Call setTheme with the argument being the text after "theme"
                    setTheme(cmdText.slice(5))
                }
                else if (cmdText == "about") {
                   about(); 
                }
                else if (cmdText == "clear") {
                   clear(); 
                }
                else if (cmdText == "projects") {
                    projects();
                }
                else if (cmdText == "experience"){
                    experience();
                }
                else if (cmdText == "skills") {
                    skills();
                }
                else if (cmdText == "activities") {
                    involvementAndActivities();
                }
                else if (cmdText == "interests") {
                    interests();
                }
                /*else if (cmdText == "gui") {
                    gui();
                }*/
                else {
                    print(errorMsg);
                }
                
                newInput(cmd);
            }

            screen.addEventListener("mousedown", (event) => {
                const prompt = document.activeElement;
                if (event.button === 0 && prompt?.matches("#term .cmd") && event.target !== prompt) {
                    event.preventDefault();
                }
            });

            screen.addEventListener("click", (event) => {
                if (event.target.closest("a, input") || window.getSelection()?.isCollapsed === false) {
                    return;
                }

                term.querySelector(".cmd:enabled")?.focus();
            });

            term.addEventListener("input", () => {
                document.documentElement.classList.add("is-typing");
            });

            function showPointer() {
                document.documentElement.classList.remove("is-typing");
            }

            document.addEventListener("pointerdown", showPointer);
            document.addEventListener("pointermove", showPointer);

            boot(bootMessage);
