import LoadingBar from 'views/LoadingBar.js'

class RenderQueue {

  constructor(progressReporter) {
    this.actions = [];
    this.callbacks = [];
    this.startFrame = false;
    this.skipFrame = false;
    this.lastTime = 0;

    this.totalActions = 0;
    // The reporter (progress bar) is injectable so the queue can be
    // unit tested without a DOM. Defaults to the DOM loading bar.
    this.loadingBar = progressReporter || new LoadingBar();
  }

  start() {
    this.startFrame = true;
    this.lastTime = Date.now();
    this.loadingBar.show();
  }

  update() {
    if (this.startFrame == false) {
      if (this.actions.length > 0) {
        this.doNextAction();
      } else {
        this.checkCallbacks();
      }
    } else {
      this.startFrame = false;
      // first frame after actions added
      this.totalActions = this.actions.length;
    }
  }

  doNextAction() {

    let thisTime = Date.now();
    let totalTime = thisTime - this.lastTime;

    this.lastTime = thisTime;

    this.actions[0]();
    this.actions.shift();

    let progress = this.totalActions > 0
      ? 1.0 - (this.actions.length / this.totalActions)
      : 0;
    this.loadingBar.update(progress);
  }

  addAction(action) {
    this.actions.push(action);
  }

  addCallback(callback) {
    this.callbacks.push(callback);
  }

  checkCallbacks() {
    if (this.callbacks.length > 0) {
      this.executeCallbacks();
    }
  }

  executeCallbacks() {
    for (let i=0; i<this.callbacks.length; i++) {
      this.callbacks[i]();
      // console.log("rendering complete");
    }

    this.loadingBar.hide();

    this.callbacks = [];
  }

}

export default RenderQueue;
