package com.fitness.fitness_backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration;

@SpringBootApplication(exclude = {DataSourceAutoConfiguration.class})
public class FitnessBackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(FitnessBackendApplication.class, args);
	}
}