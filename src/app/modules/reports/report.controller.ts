import type { Request, Response} from "express"
import { catchAsync } from "../../utils/catchAsync"
import { sendResponse } from "../../utils/sendResponse"
import { StatusCodes } from "http-status-codes"
import { ReportService } from "./report.service"


// ── Request Report Data ─────────────────────────────────────────────
const requestReport = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
const projectId = req.params.projectId as string;

  console.log("Controller - userId:", userId);
  console.log("Controller - projectId:", projectId);

  const result = await ReportService.requestReport(userId, projectId);

  return sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Report data fetched successfully",
    data: result,
  });
});
// ─☺──☺──☺── listReport ─────────────────────────────────────────────
const listReport=catchAsync(async(req:Request ,res:Response)=>{ 
  sendResponse(res,{
    success:true,
    statusCode:StatusCodes.OK,
    message:"",
    data:""
  })
})
// ─☺──☺──☺── getReport ──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺─
const getReport=catchAsync(async(req:Request ,res:Response)=>{ 
  sendResponse(res,{
    success:true,
    statusCode:StatusCodes.OK,
    message:"",
    data:""
  })
})
// ─☺──☺──☺── downloadReport ──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺─
const downloadReport=catchAsync(async(req:Request ,res:Response)=>{ 
  sendResponse(res,{
    success:true,
    statusCode:StatusCodes.OK,
    message:"",
    data:""
  })
})
// ─☺──☺──☺── getReportStatus ──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺─
const getReportStatus=catchAsync(async(req:Request ,res:Response)=>{ 
  sendResponse(res,{
    success:true,
    statusCode:StatusCodes.OK,
    message:"",
    data:""
  })
})
// ─☺──☺──☺── generateShareLink ──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺─
const generateShareLink=catchAsync(async(req:Request ,res:Response)=>{ 
  sendResponse(res,{
    success:true,
    statusCode:StatusCodes.OK,
    message:"",
    data:""
  })
})
// ─☺──☺──☺── accessSharedReport  ──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺─
const accessSharedReport=catchAsync(async(req:Request ,res:Response)=>{ 
  sendResponse(res,{
    success:true,
    statusCode:StatusCodes.OK,
    message:"",
    data:""
  })
})
// ─☺──☺──☺── deleteReport ──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺──☺─
const deleteReport=catchAsync(async(req:Request ,res:Response)=>{ 
  sendResponse(res,{
    success:true,
    statusCode:StatusCodes.OK,
    message:"",
    data:""
  })
})



export const reportController={
  requestReport,
  listReport,
  getReport,
  downloadReport,
  getReportStatus,
  generateShareLink,
  accessSharedReport,
  deleteReport,
}