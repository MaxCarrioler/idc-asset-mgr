package com.dcasset.accessory.service;

import com.dcasset.accessory.entity.AccessoryChangeLogEntity;
import com.dcasset.accessory.repository.AccessoryChangeLogRepository;
import com.dcasset.common.dto.AccessoryChangeLogDTO;
import com.dcasset.security.CurrentUser;
import com.dcasset.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AccessoryChangeLogServiceImpl implements AccessoryChangeLogService {

    private final AccessoryChangeLogRepository repository;

    @Override
    public List<AccessoryChangeLogDTO> listByServerId(Long serverId) {
        return repository.findByServerIdOrderByCreatedAtDesc(serverId).stream()
                .map(this::toDto)
                .toList();
    }

    @Override
    @Transactional
    public AccessoryChangeLogDTO logChange(AccessoryChangeLogDTO dto) {
        AccessoryChangeLogEntity entity = new AccessoryChangeLogEntity();
        BeanUtils.copyProperties(dto, entity, "id");

        CurrentUser user = SecurityUtils.getUser();
        if (user != null) {
            entity.setOperatorId(user.getId());
            String name = user.getNickname() != null && !user.getNickname().isBlank()
                    ? user.getNickname()
                    : user.getUsername();
            entity.setOperatorName(name);
        }

        return toDto(repository.save(entity));
    }

    private AccessoryChangeLogDTO toDto(AccessoryChangeLogEntity entity) {
        AccessoryChangeLogDTO dto = new AccessoryChangeLogDTO();
        BeanUtils.copyProperties(entity, dto);
        return dto;
    }
}
