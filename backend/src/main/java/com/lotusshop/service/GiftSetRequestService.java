package com.lotusshop.service;

import com.lotusshop.dto.CreateGiftSetRequest;
import com.lotusshop.dto.GiftSetRequestResponse;
import com.lotusshop.exception.BusinessException;
import com.lotusshop.exception.ResourceNotFoundException;
import com.lotusshop.model.Ambassador;
import com.lotusshop.model.GiftRequestStatus;
import com.lotusshop.model.GiftSetRequest;
import com.lotusshop.repository.AmbassadorRepository;
import com.lotusshop.repository.GiftSetRequestRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Locale;

@Service
public class GiftSetRequestService {

    private static final Logger log = LoggerFactory.getLogger(GiftSetRequestService.class);
    private static final BigDecimal SERVICE_COMMISSION_RATE = new BigDecimal("8.00");
    private static final BigDecimal MIN_BUDGET_PER_SET = new BigDecimal("150000");

    private final GiftSetRequestRepository giftSetRequestRepository;
    private final AmbassadorRepository ambassadorRepository;

    public GiftSetRequestService(
            GiftSetRequestRepository giftSetRequestRepository,
            AmbassadorRepository ambassadorRepository
    ) {
        this.giftSetRequestRepository = giftSetRequestRepository;
        this.ambassadorRepository = ambassadorRepository;
    }

    public List<GiftSetRequestResponse> getAllRequests() {
        return getRequests(null, null);
    }

    public List<GiftSetRequestResponse> getRequests(GiftRequestStatus status, String search) {
        String q = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        return giftSetRequestRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(g -> status == null || g.getStatus() == status)
                .filter(g -> q.isEmpty()
                        || g.getRequestCode().toLowerCase(Locale.ROOT).contains(q)
                        || g.getRequesterName().toLowerCase(Locale.ROOT).contains(q)
                        || g.getRequesterPhone().toLowerCase(Locale.ROOT).contains(q)
                        || (g.getOrganizationName() != null && g.getOrganizationName().toLowerCase(Locale.ROOT).contains(q))
                        || (g.getAmbassadorCode() != null && g.getAmbassadorCode().toLowerCase(Locale.ROOT).contains(q)))
                .map(GiftSetRequestResponse::from)
                .toList();
    }

    @Transactional
    public GiftSetRequestResponse createRequest(CreateGiftSetRequest req) {
        String normalizedPhone = req.requesterPhone().trim().replaceAll("\\s+", "");
        if (!normalizedPhone.matches("^[0-9]{9,12}$")) {
            throw new BusinessException("Số điện thoại liên hệ không hợp lệ (9-12 chữ số)");
        }

        // [FIX SQA-BUG-06B] Service-level validation for quantity >= 5 and budgetPerSet >= 150,000 VND
        if (req.quantity() == null || req.quantity() < 5) {
            throw new BusinessException("Dịch vụ thiết kế riêng áp dụng cho số lượng tối thiểu từ 5 set quà");
        }
        if (req.budgetPerSet() == null || req.budgetPerSet().compareTo(MIN_BUDGET_PER_SET) < 0) {
            throw new BusinessException("Ngân sách tối thiểu mỗi set quà Sen là 150.000đ");
        }

        BigDecimal estimatedTotal = req.budgetPerSet().multiply(BigDecimal.valueOf(req.quantity()));

        String resolvedAmbassadorCode = null;
        BigDecimal estimatedCommission = BigDecimal.ZERO;

        if (req.ambassadorCode() != null && !req.ambassadorCode().isBlank()) {
            String code = req.ambassadorCode().trim().toUpperCase(Locale.ROOT);
            Ambassador ambassador = ambassadorRepository.findByCodeIgnoreCase(code)
                    .filter(Ambassador::isActive)
                    .orElseThrow(() -> new BusinessException("Mã Đại sứ giới thiệu \"" + code + "\" không tồn tại"));
            if (normalizedPhone.equals(ambassador.getPhone())) {
                throw new BusinessException("Đại sứ không được tự gửi yêu cầu gắn mã giới thiệu của chính mình");
            }
            resolvedAmbassadorCode = ambassador.getCode();
            estimatedCommission = estimatedTotal
                    .multiply(SERVICE_COMMISSION_RATE)
                    .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
        }

        GiftSetRequest entity = new GiftSetRequest();
        entity.setRequestCode(generateNextRequestCode());
        entity.setRequesterName(req.requesterName().trim());
        entity.setRequesterPhone(normalizedPhone);
        entity.setOrganizationName(req.organizationName() == null ? "" : req.organizationName().trim());
        entity.setOccasion(req.occasion().trim());
        entity.setQuantity(req.quantity());
        entity.setBudgetPerSet(req.budgetPerSet());
        entity.setEstimatedTotal(estimatedTotal);
        entity.setCustomEngraving(req.customEngraving() == null ? "" : req.customEngraving().trim());
        entity.setAmbassadorCode(resolvedAmbassadorCode);
        entity.setEstimatedCommission(estimatedCommission);
        entity.setStatus(GiftRequestStatus.NEW);
        entity.setNotes(req.notes() == null ? "" : req.notes().trim());

        GiftSetRequest saved = giftSetRequestRepository.save(entity);
        log.info("[AUDIT-GIFT-REQ] Created request {} qty={} total={}",
                saved.getRequestCode(), saved.getQuantity(), saved.getEstimatedTotal());
        return GiftSetRequestResponse.from(saved);
    }

    @Transactional
    public GiftSetRequestResponse updateStatus(Long id, GiftRequestStatus status) {
        GiftSetRequest entity = giftSetRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy yêu cầu set quà ID: " + id));
        GiftRequestStatus current = entity.getStatus();
        if (current == status) {
            throw new BusinessException("Yêu cầu set quà đã ở trạng thái " + status.getLabel());
        }
        boolean validTransition = switch (current) {
            case NEW -> status == GiftRequestStatus.QUOTED
                    || status == GiftRequestStatus.COMPLETED
                    || status == GiftRequestStatus.CANCELLED;
            case QUOTED -> status == GiftRequestStatus.COMPLETED
                    || status == GiftRequestStatus.CANCELLED;
            case COMPLETED, CANCELLED -> false;
        };
        if (!validTransition) {
            throw new BusinessException("Không thể chuyển trạng thái yêu cầu set quà từ \""
                    + current.getLabel() + "\" sang \"" + status.getLabel() + "\"");
        }
        entity.setStatus(status);
        GiftSetRequest saved = giftSetRequestRepository.save(entity);
        log.info("[AUDIT-GIFT-STATUS] Updated {} from {} to {}", saved.getRequestCode(), current, status);
        return GiftSetRequestResponse.from(saved);
    }

    private String generateNextRequestCode() {
        long nextNumber = 2001 + giftSetRequestRepository.count();
        while (giftSetRequestRepository.existsByRequestCode("GIFT-" + nextNumber)) {
            nextNumber++;
        }
        return "GIFT-" + nextNumber;
    }
}
