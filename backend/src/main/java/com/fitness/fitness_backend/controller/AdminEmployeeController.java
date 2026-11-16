package com.fitness.fitness_backend.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fitness.fitness_backend.dto.request.SaveEmployeeRequest;
import com.fitness.fitness_backend.dto.request.SavePayrollRequest;
import com.fitness.fitness_backend.dto.response.EmployeeResponse;
import com.fitness.fitness_backend.dto.response.PayrollResponse;
import com.fitness.fitness_backend.service.AdminEmployeeService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminEmployeeController {

	private final AdminEmployeeService employeeService;

	@PreAuthorize("hasRole('ADMIN')")
	@GetMapping("/employees")
	public ResponseEntity<List<EmployeeResponse>> getEmployees() {
		return ResponseEntity.ok(employeeService.getEmployees());
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PostMapping("/employees")
	public ResponseEntity<EmployeeResponse> saveEmployee(@RequestBody SaveEmployeeRequest request) {
		return ResponseEntity.ok(employeeService.saveEmployee(request));
	}

	@PreAuthorize("hasRole('ADMIN')")
	@PutMapping("/employees/{id}")
	public ResponseEntity<EmployeeResponse> updateEmployee(@PathVariable Long id, @RequestBody SaveEmployeeRequest request) {
		SaveEmployeeRequest withId = new SaveEmployeeRequest(
				id, request.name(), request.email(), request.phone(),
				request.employeeType(), request.employmentType(), request.position(),
				request.baseSalary(), request.hourlyRate(), request.showRate(), request.status());
		return ResponseEntity.ok(employeeService.saveEmployee(withId));
	}

	@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_PAYROLL')")
	@GetMapping("/payroll")
	public ResponseEntity<List<PayrollResponse>> getPayroll(@RequestParam String month) {
		return ResponseEntity.ok(employeeService.getPayroll(month));
	}

	@PreAuthorize("hasRole('ADMIN') or hasAuthority('PERM_PAYROLL')")
	@PostMapping("/payroll")
	public ResponseEntity<PayrollResponse> savePayroll(@RequestBody SavePayrollRequest request) {
		return ResponseEntity.ok(employeeService.savePayroll(request));
	}
}
