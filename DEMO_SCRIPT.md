# SentinelHEX: Live Hackathon Demo Script

*Use this script step-by-step during your presentation to impress the judges. It is designed to show off the real-time AI capabilities, the premium UI, and the integration with your live MongoDB Atlas cluster.*

---

## 🎬 Pre-Demo Setup (Before you present)

1. Make sure Docker Desktop is running.
2. In your terminal, inside the `SentinalHEX` folder, start the environment:
   ```bash
   make up
   ```
3. Open your browser and go to **[http://localhost:3000](http://localhost:3000)**.
4. Open your **MongoDB Atlas** dashboard in another tab, and navigate to the `sentinelhex` database -> `alerts` collection so you can prove the data is real.

---

## 🎤 The Pitch & Demo Flow

### Step 1: The Hook & Architecture (1 minute)
**What you say:**
> *"MongoDB databases are frequent targets for data exfiltration, but traditional security relies on static rules that hackers easily bypass. We built **SentinelHEX**, an AI-powered security intelligence platform that uses Machine Learning to establish behavioral baselines for every user."*

**What you show:**
*   Show the blank/idle Dashboard at `localhost:3000`. Point out the sleekUI and the "Live" indicator in the top right.
*   Mention the architecture: *"We are streaming raw MongoDB logs through Kafka into a Python AI Engine. The engine uses NLP (sentence-BERT) and Anomaly Detection (Isolation Forest) to score threats, then writes them in real-time to our live MongoDB Atlas cluster."*

---

### Step 2: Normal Operations (30 seconds)
**What you do:**
*   Open a terminal and run the background simulation:
    ```bash
    make simulate
    ```
**What you say:**
> *"Right now, we are simulating standard database traffic. Users are logging in from normal IPs during their standard working hours, and fetching standard amounts of data. The AI engine is analyzing this in real-time via Kafka, but because it matches their behavioral baseline, no alerts are triggered."*

*(Let `make simulate` run for a few seconds to prove the dashboard remains calm and secure).*

---

### Step 3: Triggering the "Ghost Hunter" Attack (1 minute)
**What you do:**
*   Stop `make simulate` (Ctrl+C).
*   Run the actual attack scenario:
    ```bash
    make demo
    ```

**What you say:**
> *"Now, let's look at a credential compromise scenario. A hacker has stolen Alice's credentials and is logging in from a new IP address at 3:00 AM. Traditional systems see a valid password and let them in. Let's see what SentinelHEX does."*

**What you show:**
*   Watch the Dashboard perfectly light up! The **Live Alerts** feed will populate with `[GHOST]` alerts.
*   Point to the **Users at Risk** card (Alice's risk bar will shoot into the red).
*   **Action:** Click on one of the new Ghost alerts in the Live Feed.
*   Show the judges the **Alert Detail Modal**: *"Our 'Ghost Hunter' Isolation Forest model instantly caught this. You can see the exact breakdown: the IP familiarity was 0%, and the login hour was a severe anomaly compared to Alice's historical baseline."*

---

### Step 4: Triggering "Exfiltration Sentinel" (1 minute)
**What you say:**
> *"What if an insider threat—a rogue employee—decides to slowly scrape the customer database? They are using their normal IP and normal hours, so Ghost Hunter won't catch them. This is where our 'Exfiltration Sentinel' comes in, utilizing time-series analysis."*

**What you show:**
*   By now, the `make demo` script has triggered Phase 3 (Exfiltration).
*   Point to the **Volume Anomaly Timeline** chart at the bottom of the dashboard.
*   Show the judges the massive spikes in "Docs Returned" that the chart is rendering, and how the **Threat Score** line jumps alongside it.
*   **Action:** Click on an `[EXFILTRATION]` alert.
*   *"The model detected an escalating data grab. They pulled 4,000 documents, then 28,000 documents containing PII. Our sentence-transformer NLP model also analyzed the raw query and flagged the semantic intent as malicious."*

---

### Step 5: The "Real Data" Proof (30 seconds)
**What you say:**
> *"Everything you just saw isn't a front-end mockup. It's fully functional."*

**What you show:**
*   Switch to your **MongoDB Atlas** tab.
*   Refresh the `alerts` collection.
*   Show the judges the real JSON documents sitting in your cloud database, complete with the AI threat scores and analysis metadata.

**Closing statement:**
> *"With SentinelHEX and MongoDB Atlas, we've reduced the Mean Time To Detect (MTTD) a data breach from months down to milliseconds."*
