const SAMPLE_DATA = {
  general: [
    {pid:'P1',arrivalTime:0,burstTime:8,priority:3},
    {pid:'P2',arrivalTime:1,burstTime:4,priority:1},
    {pid:'P3',arrivalTime:2,burstTime:9,priority:4},
    {pid:'P4',arrivalTime:3,burstTime:5,priority:2},
    {pid:'P5',arrivalTime:4,burstTime:2,priority:5},
  ],
  roundRobin: [
    {pid:'P1',arrivalTime:0,burstTime:10,priority:2},
    {pid:'P2',arrivalTime:0,burstTime:6, priority:1},
    {pid:'P3',arrivalTime:0,burstTime:4, priority:3},
    {pid:'P4',arrivalTime:2,burstTime:8, priority:4},
    {pid:'P5',arrivalTime:4,burstTime:3, priority:2},
  ],
  priority: [
    {pid:'P1',arrivalTime:0,burstTime:5,priority:3},
    {pid:'P2',arrivalTime:1,burstTime:3,priority:1},
    {pid:'P3',arrivalTime:2,burstTime:8,priority:4},
    {pid:'P4',arrivalTime:3,burstTime:2,priority:2},
    {pid:'P5',arrivalTime:5,burstTime:4,priority:5},
  ],
  forAlgo(a) {
    if (a==='rr')          return this.roundRobin;
    if (a==='priorityNP')  return this.priority;
    return this.general;
  },
};