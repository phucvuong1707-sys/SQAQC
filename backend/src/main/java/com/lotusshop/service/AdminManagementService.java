package com.lotusshop.service;

import com.lotusshop.dto.AdminAmbassadorResponse;
import com.lotusshop.dto.AdminUserResponse;
import com.lotusshop.exception.BusinessException;
import com.lotusshop.exception.ResourceNotFoundException;
import com.lotusshop.model.Ambassador;
import com.lotusshop.model.AppUser;
import com.lotusshop.model.GiftRequestStatus;
import com.lotusshop.model.GiftSetRequest;
import com.lotusshop.model.Order;
import com.lotusshop.model.OrderStatus;
import com.lotusshop.model.UserRole;
import com.lotusshop.repository.AmbassadorRepository;
import com.lotusshop.repository.AppUserRepository;
import com.lotusshop.repository.GiftSetRequestRepository;
import com.lotusshop.repository.OrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Locale;

@Service
public class AdminManagementService {

    private static final Logger log = LoggerFactory.getLogger(AdminManagementService.class);

    private final AmbassadorRepository ambassadorRepository;
    private final OrderRepository orderRepository;
    private final GiftSetRequestRepository giftSetRequestRepository;
    private final AppUserRepository appUserRepository;

    public AdminManagementService(
            AmbassadorRepository ambassadorRepository,
            OrderRepository orderRepository,
            GiftSetRequestRepository giftSetRequestRepository,
            AppUserRepository appUserRepository
    ) {
        this.ambassadorRepository = ambassadorRepository;
        this.orderRepository = orderRepository;
        this.giftSetRequestRepository = giftSetRequestRepository;
        this.appUserRepository = appUserRepository;
    }

    public List<AdminAmbassadorResponse> getAllAmbassadorsWithMetrics() {
        return getAllAmbassadorsWithMetrics(null, null);
    }

    public List<AdminAmbassadorResponse> getAllAmbassadorsWithMetrics(Boolean activeFilter, String search) {
        String q = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        return ambassadorRepository.findAllByOrderByCodeAsc().stream()
                .filter(a -> activeFilter == null || a.isActive() == activeFilter)
                .filter(a -> q.isEmpty()
                        || a.getCode().toLowerCase(Locale.ROOT).contains(q)
                        || a.getName().toLowerCase(Locale.ROOT).contains(q)
                        || a.getSegment().toLowerCase(Locale.ROOT).contains(q)
                        || a.getEmail().toLowerCase(Locale.ROOT).contains(q)
                        || a.getPhone().toLowerCase(Locale.ROOT).contains(q))
                .map(this::toAdminAmbassadorResponse)
                .toList();
    }

    @Transactional
    public AdminAmbassadorResponse updateAmbassadorStatus(Long id, boolean active, String adminUsername) {
        Ambassador ambassador = ambassadorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy Đại sứ với ID: " + id));
        ambassador.setActive(active);
        Ambassador saved = ambassadorRepository.save(ambassador);
        log.info("[AUDIT-ADMIN-AMB] Admin '{}' set ambassador '{}' active={}",
                adminUsername, saved.getCode(), active);
        return toAdminAmbassadorResponse(saved);
    }

    @Transactional
    public AdminAmbassadorResponse updateAmbassadorCommission(
            Long id,
            BigDecimal commissionRate,
            BigDecimal partnerDiscountRate,
            String adminUsername
    ) {
        Ambassador ambassador = ambassadorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy Đại sứ với ID: " + id));
        ambassador.setCommissionRate(commissionRate);
        ambassador.setPartnerDiscountRate(partnerDiscountRate);
        Ambassador saved = ambassadorRepository.save(ambassador);
        log.info("[AUDIT-ADMIN-AMB] Admin '{}' updated '{}' commissionRate={}% partnerDiscount={}%",
                adminUsername, saved.getCode(), commissionRate, partnerDiscountRate);
        return toAdminAmbassadorResponse(saved);
    }

    public List<AdminUserResponse> getAllUsers(UserRole roleFilter, String search) {
        String q = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        return appUserRepository.findAllByOrderByIdAsc().stream()
                .filter(u -> roleFilter == null || u.getRole() == roleFilter)
                .filter(u -> q.isEmpty()
                        || u.getUsername().toLowerCase(Locale.ROOT).contains(q)
                        || u.getFullName().toLowerCase(Locale.ROOT).contains(q)
                        || (u.getPhone() != null && u.getPhone().toLowerCase(Locale.ROOT).contains(q))
                        || (u.getAmbassadorCode() != null && u.getAmbassadorCode().toLowerCase(Locale.ROOT).contains(q)))
                .map(AdminUserResponse::from)
                .toList();
    }

    @Transactional
    public AdminUserResponse updateUserStatus(Long id, boolean active, String adminUsername) {
        AppUser user = appUserRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản với ID: " + id));
        if (!active && user.getUsername().equalsIgnoreCase(adminUsername)) {
            throw new BusinessException("Không thể tự khóa tài khoản Quản trị viên đang đăng nhập");
        }
        user.setActive(active);
        AppUser saved = appUserRepository.save(user);
        log.info("[AUDIT-ADMIN-USER] Admin '{}' set user '{}' active={}",
                adminUsername, saved.getUsername(), active);
        return AdminUserResponse.from(saved);
    }

    @Transactional
    public AdminUserResponse updateUserRole(
            Long id,
            UserRole targetRole,
            String rawAmbassadorCode,
            String adminUsername
    ) {
        AppUser user = appUserRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản với ID: " + id));
        if (user.getUsername().equalsIgnoreCase(adminUsername) && targetRole != UserRole.ADMIN) {
            throw new BusinessException("Không thể tự hạ quyền tài khoản Quản trị viên đang đăng nhập");
        }

        String resolvedCode = null;
        if (targetRole == UserRole.AMBASSADOR) {
            if (rawAmbassadorCode != null && !rawAmbassadorCode.isBlank()) {
                String normalized = rawAmbassadorCode.trim().toUpperCase(Locale.ROOT);
                Ambassador amb = ambassadorRepository.findByCodeIgnoreCase(normalized)
                        .orElseThrow(() -> new BusinessException("Mã Đại sứ \"" + normalized + "\" không tồn tại trong hệ thống"));
                resolvedCode = amb.getCode();
            } else if (user.getAmbassadorCode() != null && !user.getAmbassadorCode().isBlank()) {
                resolvedCode = user.getAmbassadorCode();
            } else {
                throw new BusinessException("Vui lòng chọn Mã Đại sứ liên kết khi cấp vai trò Đại sứ");
            }
        }

        user.setRole(targetRole);
        user.setAmbassadorCode(resolvedCode);
        AppUser saved = appUserRepository.save(user);
        log.info("[AUDIT-ADMIN-USER] Admin '{}' updated user '{}' role={} ambassadorCode={}",
                adminUsername, saved.getUsername(), targetRole, resolvedCode);
        return AdminUserResponse.from(saved);
    }

    private AdminAmbassadorResponse toAdminAmbassadorResponse(Ambassador ambassador) {
        List<Order> orders = orderRepository.findByAmbassadorCodeIgnoreCaseOrderByCreatedAtDesc(ambassador.getCode());
        List<GiftSetRequest> giftRequests = giftSetRequestRepository
                .findByAmbassadorCodeIgnoreCaseOrderByCreatedAtDesc(ambassador.getCode());

        int completedCount = 0;
        int pendingCount = 0;
        int cancelledCount = 0;
        BigDecimal completedNetRevenue = BigDecimal.ZERO;
        BigDecimal earnedCommission = BigDecimal.ZERO;
        BigDecimal pendingCommission = BigDecimal.ZERO;

        for (Order order : orders) {
            if (order.getStatus() == OrderStatus.COMPLETED) {
                completedCount++;
                completedNetRevenue = completedNetRevenue.add(order.getFinalTotal());
                BigDecimal validCommission = order.getFinalTotal()
                        .multiply(ambassador.getCommissionRate())
                        .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
                earnedCommission = earnedCommission.add(validCommission);
            } else if (order.getStatus() == OrderStatus.CANCELLED) {
                cancelledCount++;
            } else {
                pendingCount++;
                BigDecimal estPending = order.getFinalTotal()
                        .multiply(ambassador.getCommissionRate())
                        .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
                pendingCommission = pendingCommission.add(estPending);
            }
        }

        BigDecimal giftServiceCommission = giftRequests.stream()
                .filter(g -> g.getStatus() == GiftRequestStatus.COMPLETED || g.getStatus() == GiftRequestStatus.QUOTED)
                .map(GiftSetRequest::getEstimatedCommission)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalPayoutEligible = earnedCommission.add(giftServiceCommission);
        String tier = resolveTier(completedNetRevenue);

        return new AdminAmbassadorResponse(
                ambassador.getId(),
                ambassador.getCode(),
                ambassador.getName(),
                ambassador.getSegment(),
                ambassador.getPhone(),
                ambassador.getEmail(),
                ambassador.getBio(),
                ambassador.getAvatarUrl(),
                ambassador.getCommissionRate(),
                ambassador.getPartnerDiscountRate(),
                ambassador.isActive(),
                ambassador.getCreatedAt(),
                orders.size(),
                completedCount,
                pendingCount,
                cancelledCount,
                completedNetRevenue,
                earnedCommission,
                pendingCommission,
                giftServiceCommission,
                totalPayoutEligible,
                giftRequests.size(),
                tier
        );
    }

    private String resolveTier(BigDecimal completedRevenue) {
        if (completedRevenue.compareTo(new BigDecimal("5000000")) >= 0) {
            return "Lotus Gold Partner";
        }
        if (completedRevenue.compareTo(new BigDecimal("2000000")) >= 0) {
            return "Lotus Emerald Partner";
        }
        return "Lotus Seed Partner";
    }
}
