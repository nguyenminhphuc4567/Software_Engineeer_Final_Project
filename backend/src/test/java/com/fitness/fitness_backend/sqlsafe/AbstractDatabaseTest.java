package com.fitness.fitness_backend.sqlsafe;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

/** Mỗi test chạy trong một transaction và được rollback. */
@SpringBootTest
@ActiveProfiles({ "dev", "test" })
@Transactional
abstract class AbstractDatabaseTest {
}
