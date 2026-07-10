import express from 'express';
import { EmployeesController } from '../controllers/index';

const router = express.Router();

router.get('/all', EmployeesController.AllEmployee); // paginated

router.post('/login', EmployeesController.employeeLogin);

router.post('/clockIn', EmployeesController.employeeClockIn);
router.put('/clockOut', EmployeesController.employeeClockOut);
router.get('/details/:id', EmployeesController.EmployeeById);

router.get(
  '/attendance/:id',
  EmployeesController.fetchTodaysAttendanceByEmployeeCaller,
);

router.get('/attendance', EmployeesController.fetchEmployeeAttendanceListing);
router.get('/count', EmployeesController.fetchEmployeeCount); // query params: modifierId,modiffierValue
router.get('/verify/:id', EmployeesController.verifyEmployee); // query params: pin
router.post('/startTodayShift', EmployeesController.startEmployeeShift); // body: emloyeeId,openingBalance,isMaster
router.get('/checkTodayOpenShift/:id', EmployeesController.CheckTodayOpenShift); // params: employeeId

export default router;
