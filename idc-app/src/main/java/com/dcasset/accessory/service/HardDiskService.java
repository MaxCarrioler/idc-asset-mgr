package com.dcasset.accessory.service;

import com.dcasset.common.dto.HardDiskDTO;
import com.dcasset.accessory.entity.HardDiskEntity;
import com.dcasset.accessory.repository.HardDiskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.context.annotation.Lazy;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

@Service
@RequiredArgsConstructor
public class HardDiskService extends BaseAccessoryService<HardDiskEntity, HardDiskDTO> {

    private final HardDiskRepository hardDiskRepository;
    @Lazy private final AccessoryChangeLogService accessoryChangeLogService;

    @Override
    protected JpaRepository<HardDiskEntity, Long> getRepository() {
        return hardDiskRepository;
    }

    @Override
    protected Supplier<HardDiskEntity> entitySupplier() {
        return HardDiskEntity::new;
    }

    @Override
    protected void copyDtoToEntity(HardDiskDTO dto, HardDiskEntity entity) {
        // 排除 id：编辑时前端不传 id，避免把已加载实体的主键置空导致误判为新增
        BeanUtils.copyProperties(dto, entity, "id");
    }

    @Override
    protected void copyEntityToDto(HardDiskEntity entity, HardDiskDTO dto) {
        BeanUtils.copyProperties(entity, dto);
    }

    @Override
    protected List<HardDiskEntity> findByServerId(Long serverId) {
        return hardDiskRepository.findByServerId(serverId);
    }

    @Override
    protected String notFoundMessage(Long id) {
        return "硬盘配件不存在: " + id;
    }

    @Override
    protected HardDiskDTO newDto() {
        return new HardDiskDTO();
    }

    @Override
    protected void setIdNull(HardDiskEntity entity) {
        entity.setId((Long) null);
    }

    @Override
    protected String getTypeName() {
        return "硬盘";
    }

    @Override
    protected AccessoryChangeLogService getAuditService() {
        return accessoryChangeLogService;
    }

    @Override
    protected Map<String, Object> toDetailsMap(HardDiskEntity entity) {
        Map<String, Object> map = new HashMap<>();
        BeanUtils.copyProperties(entity, map);
        return map;
    }

    @Override
    protected void checkDuplicateSerialNumber(HardDiskDTO dto) {
        if (dto.getSerialNumber() != null && !dto.getSerialNumber().isBlank()
                && dto.getServerId() != null
                && hardDiskRepository.existsByServerIdAndSerialNumber(dto.getServerId(), dto.getSerialNumber().trim())) {
            throw new IllegalArgumentException("该服务器下已存在相同序列号的硬盘: " + dto.getSerialNumber());
        }
    }

    @Override
    public boolean existsByServerIdAndSerialNumber(Long serverId, String serialNumber) {
        if (serialNumber == null || serialNumber.isBlank()) return false;
        return hardDiskRepository.existsByServerIdAndSerialNumber(serverId, serialNumber.trim());
    }
}
