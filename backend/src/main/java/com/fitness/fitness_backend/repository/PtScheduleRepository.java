package com.fitness.fitness_backend.repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.entity.PtSchedule;

import jakarta.persistence.LockModeType;
import jakarta.persistence.QueryHint;

public interface PtScheduleRepository extends JpaRepository<PtSchedule, Long> {

	List<PtSchedule> findByPt_IdAndWorkDateOrderByStartTimeAsc(Long ptId, LocalDate workDate);

	List<PtSchedule> findByPt_IdAndWorkDateBetweenOrderByWorkDateAscStartTimeAsc(
			Long ptId, LocalDate from, LocalDate to);

	List<PtSchedule> findByPt_IdAndWorkDateAndBlockedFalseOrderByStartTimeAsc(Long ptId, LocalDate workDate);

	Optional<PtSchedule> findByPt_IdAndWorkDateAndStartTime(Long ptId, LocalDate workDate, LocalTime startTime);

	/**
	 * Khóa đúng một dòng pt_schedule (SELECT ... FOR UPDATE) theo khóa thật
	 * (pt_id, work_date, start_time). start_time một mình không duy nhất vì lặp mỗi ngày.
	 * <p>
	 * Phải gọi từ một service {@code @Transactional}. Khóa chỉ sống đến khi transaction đó commit.
	 * Hai member cùng book một slot sẽ xếp hàng tối đa 3 giây, không ghi đè cùng lúc.
	 * Unique index ux_booking_active_slot vẫn là chốt chặn cuối nếu cả hai cùng lọt qua.
	 */
	@Transactional
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000"))
	@Query("""
			select s from PtSchedule s
			where s.pt.id = :ptId
			  and s.workDate = :workDate
			  and s.startTime = :startTime
			""")
	Optional<PtSchedule> findByPtIdAndStartTimeForUpdate(
			@Param("ptId") Long ptId,
			@Param("workDate") LocalDate workDate,
			@Param("startTime") LocalTime startTime);

	/**
	 * Khóa đúng dòng slot theo khóa kép (id, pt_id) trước khi tạo booking.
	 * Hai member book cùng slot phải chờ nhau; khóa giữ đến hết transaction bên ngoài.
	 */
	@Transactional
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000"))
	@Query("""
			select s from PtSchedule s
			where s.id = :scheduleId
			  and s.pt.id = :ptId
			""")
	Optional<PtSchedule> findByIdAndPtIdForUpdate(
			@Param("scheduleId") Long scheduleId,
			@Param("ptId") Long ptId);

	/**
	 * Khóa nhiều dòng pt_schedule cùng lúc (FOR UPDATE) trước khi tạo nhiều booking trong một lần đặt.
	 * Gọi trước phải truyền scheduleIds đã sắp xếp tăng dần và loại trùng: cùng một thứ tự khóa giữa
	 * các transaction chạy đồng thời giúp giảm nguy cơ deadlock so với khóa theo thứ tự ngẫu nhiên.
	 * Trả về ít hơn scheduleIds.size() nghĩa là có id không tồn tại hoặc không thuộc PT này.
	 */
	@Transactional
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000"))
	@Query("""
			select s from PtSchedule s
			where s.id in :scheduleIds
			  and s.pt.id = :ptId
			order by s.id asc
			""")
	List<PtSchedule> findAllByIdInAndPtIdForUpdate(
			@Param("scheduleIds") List<Long> scheduleIds,
			@Param("ptId") Long ptId);
}
