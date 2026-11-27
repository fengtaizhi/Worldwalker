const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');

if (!isMainThread) {
  const env = workerData.experiment
    ? workerData.experiment.kind === 'fixed-combat'
      ? require('./fixed-combat.cjs').createExperiment(workerData.html, workerData.experiment)
      : require('./zero-draft.cjs').createExperiment(workerData.html, workerData.experiment)
    : require('./training-environment.cjs').createEnvironment(workerData.html);
  parentPort.on('message', ({ id, weights, seeds }) => {
    try {
      let reward = 0, clears = 0, wins = 0;
      for (const seed of seeds) {
        const episode = env.episode(seed, weights);
        reward += episode.reward;
        clears += Number(episode.result.outcome === 'won');
        wins += episode.result.wins;
      }
      parentPort.postMessage({ id, result: { meanReward: reward / seeds.length,
        clears, episodes: seeds.length, battleWins: wins } });
    } catch (error) { parentPort.postMessage({ id, error: error.stack }); }
  });
} else {
  class TrainingWorkers {
    constructor(html, count, experiment = null) {
      this.jobs = [];
      this.nextId = 0;
      this.failure = null;
      this.workers = Array.from({ length: count }, () => {
        const slot = { worker: new Worker(__filename, { workerData: { html, experiment } }), job: null };
        slot.worker.on('message', message => {
          const job = slot.job;
          if (!job || message.id !== job.id) return this.fail(Error('Mismatched training worker response'));
          slot.job = null;
          if (message.error) this.fail(Error(message.error), job);
          else { job.resolve(message.result); this.dispatch(); }
        });
        slot.worker.on('error', error => this.fail(error));
        slot.worker.on('exit', code => { if (code && !this.closing) this.fail(Error('Training worker exited: ' + code)); });
        return slot;
      });
    }
    evaluate(weights, seeds) {
      if (this.failure) return Promise.reject(this.failure);
      return new Promise((resolve, reject) => {
        this.jobs.push({ id: this.nextId++, weights, seeds, resolve, reject });
        this.dispatch();
      });
    }
    dispatch() {
      for (const slot of this.workers) if (!slot.job && this.jobs.length) {
        slot.job = this.jobs.shift();
        const { id, weights, seeds } = slot.job;
        slot.worker.postMessage({ id, weights, seeds });
      }
    }
    fail(error, current) {
      this.failure = error;
      current?.reject(error);
      for (const job of this.jobs.splice(0)) job.reject(error);
      for (const slot of this.workers) if (slot.job) { slot.job.reject(error); slot.job = null; }
    }
    async close() {
      this.closing = true;
      await Promise.all(this.workers.map(slot => slot.worker.terminate()));
    }
  }
  module.exports = { TrainingWorkers };
}
