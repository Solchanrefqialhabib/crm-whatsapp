const env = require("../config/env");
const schedulerService = require("../modules/scheduler/service/scheduler.service");

class SchedulerEngine {
  constructor() {
    this.timer = null;
    this.busy = false;
  }

  async runOnce() {
    if (this.busy) return;
    this.busy = true;

    try {
      const jobs = await schedulerService.fetchDueJobs(10);
      for (const job of jobs) {
        const locked = await schedulerService.lockJob(job.id);
        if (!locked) continue;
        await schedulerService.execute(job);
      }
    } catch (error) {
      console.error("Scheduler engine error:", error.message);
    } finally {
      this.busy = false;
    }
  }

  start() {
    if (this.timer) return;
    this.runOnce();
    this.timer = setInterval(() => {
      this.runOnce();
    }, env.scheduler.pollMs);
    console.log(`Scheduler engine started (${env.scheduler.pollMs} ms)`);
  }

  stop() {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = null;
  }
}

module.exports = new SchedulerEngine();

