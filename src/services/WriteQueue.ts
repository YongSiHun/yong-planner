export class WriteQueue {
  private tail: Promise<void> = Promise.resolve();
  // 이전 작업이 끝난 후 저장 명령을 순서대로 실행.
  enqueue(task: () => Promise<void>): Promise<void> {
    const result = this.tail.then(task);

    this.tail = result.catch(() => {});

    return result;
  }
}
