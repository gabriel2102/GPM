import { Injectable, Logger } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";

@Injectable()
export class SchedulerJob {
  private readonly logger = new Logger(SchedulerJob.name);

  @Cron("0 */6 * * *")
  handleScheduledMonitoring() {
    this.logger.log("Scheduled monitoring placeholder triggered");
  }
}
