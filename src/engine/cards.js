// The act cards (to be written): a sheet of paper on which the act's character is brushed, stroke by stroke.

export class Cards {
  constructor(game) {
    this.game = game;
    this.active = false;
  }
  show() {
    return Promise.resolve();
  }
  skip() {}
  update() {}
  draw() {}
}
