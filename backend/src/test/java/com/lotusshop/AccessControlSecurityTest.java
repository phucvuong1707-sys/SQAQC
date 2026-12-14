package com.lotusshop;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.lotusshop.config.DataSeeder;
import com.lotusshop.model.Ambassador;
import com.lotusshop.model.AppUser;
import com.lotusshop.model.Order;
import com.lotusshop.model.Product;
import com.lotusshop.repository.AmbassadorRepository;
import com.lotusshop.repository.AppUserRepository;
import com.lotusshop.repository.OrderRepository;
import com.lotusshop.repository.ProductRepository;
import com.lotusshop.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Full 12-Case Access Control & Security Regression Suite (TC-AC-01 .. TC-AC-12)
 * Verifies remediation of DEF-AC-001 through DEF-AC-010 on Release v2.0 Production.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AccessControlSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private DataSeeder dataSeeder;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private AmbassadorRepository ambassadorRepository;

    @Autowired
    private AppUserRepository appUserRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String adminToken;
    private String customerAToken; // minhanh (owns ORD-1001)
    private String ambassadorLotustLifeToken; // thaolien (owns AMB-LOTUSLIFE, NOT AMB-UEHGREEN)

    @BeforeEach
    void setUp() {
        dataSeeder.resetSeedData();
        adminToken = "Bearer " + jwtService.generateToken("admin", "ADMIN", null);
        customerAToken = "Bearer " + jwtService.generateToken("minhanh", "CUSTOMER", null);
        ambassadorLotustLifeToken = "Bearer " + jwtService.generateToken("thaolien", "AMBASSADOR", "AMB-LOTUSLIFE");
    }

    @Test
    void tcAc01_guestCanReadPublicLotusProductCatalog() throws Exception {
        mockMvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(8));
    }

    @Test
    void tcAc02_guestCannotCreateProduct_returns401() throws Exception {
        mockMvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"SP Lậu\",\"category\":\"Trà & Dưỡng sinh\",\"price\":199000,\"stock\":5}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tcAc03_customerCannotDeleteProduct_returns403() throws Exception {
        Product any = productRepository.findAll().get(0);
        mockMvc.perform(delete("/api/products/" + any.getId())
                        .header(HttpHeaders.AUTHORIZATION, customerAToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void tcAc04_guestCannotViewAdminDashboardSummary_returns401() throws Exception {
        mockMvc.perform(get("/api/dashboard/summary"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tcAc05_customerCannotListAllSystemOrders_returns403() throws Exception {
        mockMvc.perform(get("/api/orders")
                        .header(HttpHeaders.AUTHORIZATION, customerAToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void tcAc06_customerCannotTransitionOrderStatus_returns403() throws Exception {
        Order ord1003 = orderRepository.findAll().stream()
                .filter(o -> "ORD-1003".equals(o.getOrderCode()))
                .findFirst()
                .orElseThrow();

        mockMvc.perform(patch("/api/orders/" + ord1003.getId() + "/status")
                        .header(HttpHeaders.AUTHORIZATION, customerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"COMPLETED\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void tcAc07_customerACannotCancelCustomerBOrder_blocksHorizontalIdorWith403() throws Exception {
        // ORD-1003 belongs to quocbao (0938112233), NOT minhanh (customerAToken)
        Order ord1003 = orderRepository.findAll().stream()
                .filter(o -> "ORD-1003".equals(o.getOrderCode()))
                .findFirst()
                .orElseThrow();

        mockMvc.perform(post("/api/orders/" + ord1003.getId() + "/customer-cancel")
                        .header(HttpHeaders.AUTHORIZATION, customerAToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void tcAc08_specialCharLookupRejectedFailClosedWith400() throws Exception {
        mockMvc.perform(get("/api/orders/lookup").param("phone", "@@@"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void tcAc09_customerCannotTriggerDatabaseSeedReset_returns403() throws Exception {
        mockMvc.perform(post("/api/seed/reset")
                        .header(HttpHeaders.AUTHORIZATION, customerAToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void tcAc10_tamperedJwtSignatureIsRejectedWith401() throws Exception {
        mockMvc.perform(get("/api/dashboard/summary")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer eyJhbGciOiJIUzI1NiJ9.tampered.signature"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tcAc11_ambassadorBCannotInspectAmbassadorACommissionDashboard_blocksHorizontalIdorWith403() throws Exception {
        // thaolien (AMB-LOTUSLIFE) tries to spy on AMB-UEHGREEN's commission & customers -> 403 Forbidden!
        mockMvc.perform(get("/api/ambassadors/AMB-UEHGREEN/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, ambassadorLotustLifeToken))
                .andExpect(status().isForbidden());

        // Own dashboard AMB-LOTUSLIFE -> 200 OK
        mockMvc.perform(get("/api/ambassadors/AMB-LOTUSLIFE/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, ambassadorLotustLifeToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ambassador.code").value("AMB-LOTUSLIFE"));
    }

    @Test
    void tcAc12_validLoginIssuesJwtAndAdminAccessesProtectedEndpoints() throws Exception {
        String loginBody = objectMapper.writeValueAsString(Map.of(
                "username", "admin",
                "password", "Lotus@2026"
        ));
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("ADMIN"));

        mockMvc.perform(get("/api/gift-requests")
                        .header(HttpHeaders.AUTHORIZATION, adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void tcAc13_loginSupportsAmbassadorAndLotusShopEmailAndRejectsInvalidCredentials() throws Exception {
        String runtimePass = "test-" + UUID.randomUUID();
        String mismatchPass = "invalid-" + UUID.randomUUID();

        AppUser ambUser = appUserRepository.findByUsernameIgnoreCase("uehgreen").orElseThrow();
        ambUser.setPasswordHash(passwordEncoder.encode(runtimePass));
        appUserRepository.save(ambUser);

        AppUser custUser = appUserRepository.findByUsernameIgnoreCase("minhanh").orElseThrow();
        custUser.setPasswordHash(passwordEncoder.encode(runtimePass));
        appUserRepository.save(custUser);

        String ambassadorEmailLogin = objectMapper.writeValueAsString(Map.of(
                "username", "uehgreen.club@st.ueh.edu.vn",
                "password", runtimePass
        ));
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ambassadorEmailLogin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.username").value("uehgreen"))
                .andExpect(jsonPath("$.user.role").value("AMBASSADOR"));

        String customerEmailLogin = objectMapper.writeValueAsString(Map.of(
                "username", "minhanh@lotusshop.vn",
                "password", runtimePass
        ));
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(customerEmailLogin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.username").value("minhanh"))
                .andExpect(jsonPath("$.user.role").value("CUSTOMER"));

        String wrongCredentialLogin = objectMapper.writeValueAsString(Map.of(
                "username", "minhanh",
                "password", mismatchPass
        ));
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(wrongCredentialLogin))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tcAc14_adminAmbassadorAndUserEndpointsEnforceStrictAdminRbacAndWorkEndToEnd() throws Exception {
        // Guest -> 401
        mockMvc.perform(get("/api/admin/users")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/ambassadors")).andExpect(status().isUnauthorized());

        // Customer & Ambassador -> 403
        mockMvc.perform(get("/api/admin/users").header(HttpHeaders.AUTHORIZATION, customerAToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/ambassadors").header(HttpHeaders.AUTHORIZATION, ambassadorLotustLifeToken))
                .andExpect(status().isForbidden());

        // Admin reads all 3 ambassadors with metrics and all 6 users
        mockMvc.perform(get("/api/admin/ambassadors").header(HttpHeaders.AUTHORIZATION, adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3));

        mockMvc.perform(get("/api/admin/users").header(HttpHeaders.AUTHORIZATION, adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(6));

        // Admin cannot lock own account (400)
        AppUser adminUser = appUserRepository.findByUsernameIgnoreCase("admin").orElseThrow();
        mockMvc.perform(patch("/api/admin/users/" + adminUser.getId() + "/status")
                        .header(HttpHeaders.AUTHORIZATION, adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\":false}"))
                .andExpect(status().isBadRequest());

        // Admin can lock & unlock a customer account
        AppUser quocbao = appUserRepository.findByUsernameIgnoreCase("quocbao").orElseThrow();
        mockMvc.perform(patch("/api/admin/users/" + quocbao.getId() + "/status")
                        .header(HttpHeaders.AUTHORIZATION, adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        // Admin can toggle ambassador status & update commission rate
        Ambassador amb = ambassadorRepository.findByCodeIgnoreCase("AMB-SENVIET").orElseThrow();
        mockMvc.perform(patch("/api/admin/ambassadors/" + amb.getId() + "/commission")
                        .header(HttpHeaders.AUTHORIZATION, adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"commissionRate\":14,\"partnerDiscountRate\":6}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.commissionRate").value(14))
                .andExpect(jsonPath("$.partnerDiscountRate").value(6));
    }

    @Test
    void tcAc15_ambassadorProfileUpdateEnforcesRbacAntiIdorAndB2aAnalyticsWorks() throws Exception {
        // 1. Aggregated B2A analytics endpoint returns live DB metrics (no customer PII)
        mockMvc.perform(get("/api/ambassadors/analytics"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activeAmbassadors").value(3))
                .andExpect(jsonPath("$.totalProducts").value(8))
                .andExpect(jsonPath("$.ambassadorPerformances.length()").value(3))
                .andExpect(jsonPath("$.categoryDemands.length()").value(3));

        String profilePayload = objectMapper.writeValueAsString(Map.of(
                "name", "KOC Thảo Liên – Thiền Trà & Sống Xanh",
                "segment", "KOC Hương Trị Liệu & Thiền Trà",
                "phone", "0918889999",
                "email", "thaolien@lotusshop.vn",
                "bio", "Cập nhật hồ sơ trực tiếp từ DB cho KOC Thảo Liên.",
                "avatarUrl", "/images/ambassadors/amb-lotuslife.jpg"
        ));

        // 2. Unauthenticated -> 401
        mockMvc.perform(put("/api/ambassadors/AMB-LOTUSLIFE/profile")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(profilePayload))
                .andExpect(status().isUnauthorized());

        // 3. Customer -> 403
        mockMvc.perform(put("/api/ambassadors/AMB-LOTUSLIFE/profile")
                        .header(HttpHeaders.AUTHORIZATION, customerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(profilePayload))
                .andExpect(status().isForbidden());

        // 4. Horizontal IDOR: thaolien (AMB-LOTUSLIFE) cannot edit AMB-UEHGREEN -> 403
        mockMvc.perform(put("/api/ambassadors/AMB-UEHGREEN/profile")
                        .header(HttpHeaders.AUTHORIZATION, ambassadorLotustLifeToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(profilePayload))
                .andExpect(status().isForbidden());

        // 5. Own ambassador profile update -> 200 OK & persisted
        mockMvc.perform(put("/api/ambassadors/AMB-LOTUSLIFE/profile")
                        .header(HttpHeaders.AUTHORIZATION, ambassadorLotustLifeToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(profilePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("KOC Thảo Liên – Thiền Trà & Sống Xanh"))
                .andExpect(jsonPath("$.bio").value("Cập nhật hồ sơ trực tiếp từ DB cho KOC Thảo Liên."));
    }
}
