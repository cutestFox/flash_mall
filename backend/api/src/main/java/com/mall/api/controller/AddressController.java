package com.mall.api.controller;

import com.mall.api.dto.ApiResponse;
import com.mall.infra.entity.UserAddress;
import com.mall.infra.repository.UserAddressRepository;
import com.mall.infra.security.JwtUserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/addresses")
public class AddressController {

    private final UserAddressRepository addressRepository;

    public AddressController(UserAddressRepository addressRepository) {
        this.addressRepository = addressRepository;
    }

    @GetMapping
    public ApiResponse<List<UserAddress>> list(@AuthenticationPrincipal JwtUserPrincipal principal) {
        return ApiResponse.ok(addressRepository.findByUserIdOrderByIsDefaultDesc(principal.userId()));
    }

    @PostMapping
    public ApiResponse<UserAddress> create(@RequestBody Map<String, Object> body,
                                           @AuthenticationPrincipal JwtUserPrincipal principal) {
        UserAddress addr = new UserAddress();
        addr.setUserId(principal.userId());
        addr.setReceiverName((String) body.get("receiverName"));
        addr.setPhone((String) body.get("phone"));
        addr.setProvince((String) body.get("province"));
        addr.setCity((String) body.get("city"));
        addr.setDistrict((String) body.getOrDefault("district", ""));
        addr.setDetailAddress((String) body.get("detailAddress"));
        addr.setIsDefault(body.containsKey("isDefault") && (Boolean) body.get("isDefault"));

        if (Boolean.TRUE.equals(addr.getIsDefault())) {
            addressRepository.findByUserIdOrderByIsDefaultDesc(principal.userId())
                    .forEach(a -> { a.setIsDefault(false); addressRepository.save(a); });
        }

        return ApiResponse.ok("添加成功", addressRepository.save(addr));
    }

    @PutMapping("/{id}")
    public ApiResponse<UserAddress> update(@PathVariable Long id,
                                           @RequestBody Map<String, Object> body,
                                           @AuthenticationPrincipal JwtUserPrincipal principal) {
        UserAddress addr = addressRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("地址不存在"));
        if (!addr.getUserId().equals(principal.userId())) throw new RuntimeException("无权操作");

        if (body.containsKey("receiverName")) addr.setReceiverName((String) body.get("receiverName"));
        if (body.containsKey("phone")) addr.setPhone((String) body.get("phone"));
        if (body.containsKey("province")) addr.setProvince((String) body.get("province"));
        if (body.containsKey("city")) addr.setCity((String) body.get("city"));
        if (body.containsKey("district")) addr.setDistrict((String) body.getOrDefault("district", ""));
        if (body.containsKey("detailAddress")) addr.setDetailAddress((String) body.get("detailAddress"));
        if (body.containsKey("isDefault") && Boolean.TRUE.equals(body.get("isDefault"))) {
            addressRepository.findByUserIdOrderByIsDefaultDesc(principal.userId())
                    .forEach(a -> { a.setIsDefault(false); addressRepository.save(a); });
            addr.setIsDefault(true);
        }

        return ApiResponse.ok("更新成功", addressRepository.save(addr));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id,
                                    @AuthenticationPrincipal JwtUserPrincipal principal) {
        UserAddress addr = addressRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("地址不存在"));
        if (!addr.getUserId().equals(principal.userId())) throw new RuntimeException("无权操作");
        addressRepository.delete(addr);
        return ApiResponse.ok("删除成功", null);
    }
}
