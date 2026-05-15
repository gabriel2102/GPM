import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : null;

    response.status(status).json({
      success: false,
      error: {
        code: status,
        message:
          typeof exceptionResponse === "object" &&
          exceptionResponse &&
          "message" in exceptionResponse
            ? exceptionResponse.message
            : exception instanceof Error
              ? exception.message
              : "Unexpected error",
        details:
          typeof exceptionResponse === "object" &&
          exceptionResponse &&
          "error" in exceptionResponse
            ? exceptionResponse.error
            : HttpStatus[status],
      },
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
