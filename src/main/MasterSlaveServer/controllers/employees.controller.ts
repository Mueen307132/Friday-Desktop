import { Request, Response, NextFunction } from 'express';
import { EmployeesService } from '../services';

class EmployeesController {
  static async employeeLogin(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const employeeClockIn = await EmployeesService.employeeLogin(
        req.body?.pin,
      );
      return res.json(employeeClockIn);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async employeeClockIn(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const employeeClockIn = await EmployeesService.employeeClockInCaller(
        req.body,
      );
      return res.json(employeeClockIn);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async startEmployeeShift(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const shiftResult = await EmployeesService.startEmployeeShift(req.body);
      return res.json({ result: shiftResult, status: true });
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async CheckTodayOpenShift(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const shiftResult = await EmployeesService.CheckTodayOpenShift(
        req.params.id,
      );
      return res.json({ result: shiftResult, status: true });
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async employeeClockOut(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const employeeClockOut = await EmployeesService.employeeClockOutCaller(
        req.body,
      );
      return res.json(employeeClockOut);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async verifyEmployee(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const verifyEmployee = await EmployeesService.verifyEmployeeCaller(
        req.params.id,
      );
      return res.json(verifyEmployee);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async fetchEmployeeCount(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const fetchEmployeeCount =
        await EmployeesService.fetchEmployeeCountCaller();
      return res.json(fetchEmployeeCount);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async fetchEmployeeAttendanceListing(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const fetchEmployeeAttendance =
        await EmployeesService.fetchEmployeeAttendanceListingCaller();
      return res.json(fetchEmployeeAttendance);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async fetchTodaysAttendanceByEmployeeCaller(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const EmployeeAttendance =
        await EmployeesService.fetchTodaysAttendanceByEmployee(req.params.id);
      return res.json(EmployeeAttendance);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }

  static async EmployeeById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const emplopyeeDetails = await EmployeesService.EmployeeById(
        req.params.id,
      );
      return res.json(emplopyeeDetails);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
  static async AllEmployee(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<Response> {
    try {
      const emplopyeeDetails = await EmployeesService.getEmployees(req.query);
      return res.json(emplopyeeDetails);
    } catch (error: any) {
      return res.json({
        status: false,
        message: error.message || 'Something went wrong',
      });
    }
  }
}

export default EmployeesController;
