package com.fitness.fitness_backend.repository;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import com.fitness.fitness_backend.entity.Booking;
import com.fitness.fitness_backend.entity.BookingStatus;

import jakarta.persistence.LockModeType;
import jakarta.persistence.QueryHint;

public interface BookingRepository extends JpaRepository<Booking, Long> {

	List<Booking> findByMember_Id(Long memberId);

	List<Booking> findByPt_Id(Long ptId);

	List<Booking> findByMember_IdOrderByStartTimeDesc(Long memberId);

	List<Booking> findByPt_IdOrderByStartTimeDesc(Long ptId);

	boolean existsBySchedule_IdAndStatusIn(Long scheduleId, Collection<BookingStatus> statuses);

	@Query("select b.schedule.id from Booking b where b.pt.id = :ptId and b.schedule.workDate between :from and :to and b.status in :statuses")
	List<Long> findActiveScheduleIds(@Param("ptId") Long ptId, @Param("from") java.time.LocalDate from,
			@Param("to") java.time.LocalDate to, @Param("statuses") Collection<BookingStatus> statuses);

	/**
	 * Trong một danh sách scheduleId, trả về những id nào đã có booking PENDING/CONFIRMED.
	 * Dùng khi đặt nhiều khung giờ cùng lúc để báo đúng khung nào vừa bị người khác đặt trước.
	 * Đặt tên khác với {@link #findActiveScheduleIds(Long, java.time.LocalDate, java.time.LocalDate, Collection)}
	 * ở trên (4 tham số, dùng cho PtScheduleService) để không trùng chữ ký.
	 */
	@Query("""
			select b.schedule.id from Booking b
			where b.schedule.id in :scheduleIds
			  and b.status in (
			        com.fitness.fitness_backend.entity.BookingStatus.PENDING,
			        com.fitness.fitness_backend.entity.BookingStatus.CONFIRMED)
			""")
	List<Long> findBookedScheduleIds(@Param("scheduleIds") Collection<Long> scheduleIds);

	List<Booking> findByMember_IdAndStatusOrderByStartTimeDesc(Long memberId, BookingStatus status);

	List<Booking> findByPt_IdAndStatusOrderByStartTimeDesc(Long ptId, BookingStatus status);

	/**
	 * Hai khoảng [start, end) giao nhau khi start &lt; otherEnd và end &gt; otherStart.
	 * Chỉ tính PENDING và CONFIRMED (BR-05). excludeId dùng khi sửa chính booking đó.
	 */
	@Query("""
			select b from Booking b
			where b.pt.id = :ptId
			  and b.status in (
					com.fitness.fitness_backend.entity.BookingStatus.PENDING,
					com.fitness.fitness_backend.entity.BookingStatus.CONFIRMED)
			  and b.startTime < :endTime
			  and b.endTime > :startTime
			  and (:excludeId is null or b.id <> :excludeId)
			""")
	List<Booking> findActiveOverlappingByPt(
			@Param("ptId") Long ptId,
			@Param("startTime") OffsetDateTime startTime,
			@Param("endTime") OffsetDateTime endTime,
			@Param("excludeId") Long excludeId);

	/** BR-13: một hội viên không có hai booking đang hoạt động chồng giờ. */
	@Query("""
			select b from Booking b
			where b.member.id = :memberId
			  and b.status in (
					com.fitness.fitness_backend.entity.BookingStatus.PENDING,
					com.fitness.fitness_backend.entity.BookingStatus.CONFIRMED)
			  and b.startTime < :endTime
			  and b.endTime > :startTime
			  and (:excludeId is null or b.id <> :excludeId)
			""")
	List<Booking> findActiveOverlappingByMember(
			@Param("memberId") Long memberId,
			@Param("startTime") OffsetDateTime startTime,
			@Param("endTime") OffsetDateTime endTime,
			@Param("excludeId") Long excludeId);

	/**
	 * Khóa dòng booking trước khi hủy/đổi trạng thái, tránh hai staff cùng hủy một booking
	 * rồi cùng hoàn buổi. Thứ tự khóa khi hủy: booking rồi membership (createBooking khóa slot rồi
	 * membership), hai chuỗi không tạo vòng chờ nên không deadlock.
	 */
	@Transactional
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "3000"))
	@Query("select b from Booking b where b.id = :id")
	Optional<Booking> findByIdForUpdate(@Param("id") Long id);
}
