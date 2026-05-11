# CPU Scheduling Simulator

A modern, professional-grade enterprise dashboard for visualizing and analyzing CPU Scheduling Algorithms. Built for Operating Systems students, educators, and enthusiasts to understand how different scheduling policies affect process execution, waiting times, and overall system performance.

## 🚀 Features

### 🧠 Scheduling Algorithms
The simulator implements five fundamental operating system scheduling algorithms:
- **FCFS** (First Come First Serve)
- **SJF** (Shortest Job First)
- **SRTF** (Shortest Remaining Time First)
- **RR** (Round Robin)
- **Priority** (Non-preemptive)

### 📊 Visualizations & Analysis
- **Interactive Gantt Chart**: A detailed, zoomable timeline showing the execution sequence and context switches.
- **Process State Timeline**: Visualizes the lifecycle of each process across Waiting, Running, and Done states.
- **Visual Comparison Chart**: Bar charts powered by Chart.js comparing Average Waiting Time, Turnaround Time, and Response Time.
- **Compare All Mode**: Run all algorithms on the same dataset simultaneously to find the most efficient policy.
- **RR Quantum Analysis**: Evaluate multiple time quantums simultaneously for the Round Robin algorithm.
- **Starvation Detection**: Alerts when a process waits significantly longer than average.
- **Decision Trace Log**: A step-by-step text log of every decision the scheduler makes.

### 💾 Export
- Export your simulation results to **CSV** or **TXT** formats for reporting.

## 💻 Technology Stack

- **HTML5** & **CSS3** (Ultra-Modern Enterprise aesthetic with dark mode and glassmorphism)
- **JavaScript** (Vanilla JS for core scheduling logic and DOM manipulation)
- **Bootstrap 5** (For layout and responsive components)
- **Chart.js** (For visual comparison charts)

## 🚀 Getting Started

1. **Clone or Download** this repository.
2. Open `index.html` in your favorite modern web browser.
3. No build step or local server is required!

## 📖 How to Use

1. **Select an Algorithm**: Choose your desired scheduling algorithm from the top configuration panel.
2. **Define Processes**: Add processes manually or click the **Sample Data** button.
3. **Set Parameters**: Specify the Time Quantum for Round Robin (and optional Context Switch overhead).
4. **Run Simulation**: Click "Run Simulation" to generate results.
5. **Analyze**: Explore the metrics table, view the Gantt chart, and check the formulas and trace log.

## 📜 License

This project is open-source and available for educational purposes.
