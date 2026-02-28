# SentinelHEX - 2-Minute Video Demo Script

*Instructions: This script is perfectly paced at ~140 words per minute for a standard Text-to-Speech (TTS) engine, bringing it to exactly 2 minutes. Follow the visual cues on your laptop screen while the audio plays.*

---

### **[0:00 - 0:15] The Introduction**
**Visual Action:** Start with the dashboard open on the **"About Us"** tab, clearly showing your profile cards. Wait a second, then click to the **"About Project"** tab.
**TTS Audio:**
"Hey everyone, we are Team HEX. I am Vasanthadithya, and my teammate is Geethika. Today we're excited to present SentinelHEX: a next-generation, AI-driven SIEM platform built to protect MongoDB databases from advanced insider threats and data exfiltration."

---

### **[0:15 - 0:40] The Problem & Solution**
**Visual Action:** Click over to the main **"Overview"** dashboard. Scroll slowly to show the sleek UI, the empty "Top At-Risk Users" box, and the active cyan graph.
**TTS Audio:**
"Traditional security relies on rigid access rules that hackers easily bypass using stolen credentials. SentinelHEX is different. We stream live, raw database logs and analyze them via a multi-layered AI pipeline. This includes natural language processing for semantic intent, Isolation Forest machine learning to detect compromised accounts—what we call Ghost attacks—and time-series analysis to catch slow-drip data theft."

---

### **[0:40 - 1:00] Healthy Baseline**
**Visual Action:** Move your mouse over the timeline graph at the bottom. Point out how the "Docs Returned" spikes in cyan, but the red line (Max Threat Score) is completely flat at zero.
**TTS Audio:**
"Let's see it in action. Right now, our dashboard is monitoring a healthy corporate environment. You can see the query volume heartbeat in cyan on our timeline. Employees are logging in from standard IPs and requesting safe data. Our AI recognizes these baseline behaviors and keeps the threat level perfectly secure."

---

### **[1:00 - 1:30] The Active Breach (Demo Trigger)**
**Visual Action:** Move the mouse to the top right. Click the red **"▶ Run Live Demo"** button. Accept the prompt if necessary. Watch as the dashboard instantly floods with red and purple alerts, the gauge spikes, and the timeline graph shoots up with red dots!
**TTS Audio:**
"But what happens during an active breach? I'll initiate a live 30-second attack barrage. Instantly, our AI detects multiple severe anomalies. Notice the Live Feed flooding with 'Ghost' and 'Exfiltration' alerts. A hacker has bypassed traditional authentication using stolen credentials from a foreign IP at 3 AM. At the exact same time, an insider threat is attempting to dump thousands of highly sensitive customer records."

---

### **[1:30 - 1:50] The AI Analysis Breakdown**
**Visual Action:** Click on one of the **[EXFILTRATION]** or **[GHOST]** alerts in the Live Feed. When the modal opens, slowly scroll down to highlight the NLP Analysis and Exfiltration metrics inside the JSON box.
**TTS Audio:**
"If we investigate a specific alert, we get the AI's exact reasoning. It highlights the massive volume spike, the sensitive fields targeted, and the malicious semantic intent of the raw NoSQL query itself. We can instantly identify which user accounts are compromised and immediately lock them down."

---

### **[1:50 - 2:05] The Real Data Proof & Conclusion**
**Visual Action:** Close the modal. Switch tabs in your browser to the **MongoDB Atlas** UI. Refresh the `alerts` collection to prove the actual JSON documents are being written to the real remote cloud database from your AI engine.
**TTS Audio:**
"And to prove this is fully functional, here is our live MongoDB Atlas cluster, receiving the real-time AI threat scores and metadata from our Python backend. With SentinelHEX, we reduce breach detection time from months down to milliseconds. Thank you!"

---

### **End of Video**
