package com.fitness.fitness_backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

// Đã bỏ exclude DataSourceAutoConfiguration: đó là thứ đang tắt kết nối database.
@SpringBootApplication
public class FitnessBackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(FitnessBackendApplication.class, args);
	}
}
