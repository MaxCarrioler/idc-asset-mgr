package com.dcasset.accessory.service;

import com.dcasset.common.dto.AccessoryChangeLogDTO;

import java.util.List;

public interface AccessoryChangeLogService {

    List<AccessoryChangeLogDTO> listByServerId(Long serverId);

    AccessoryChangeLogDTO logChange(AccessoryChangeLogDTO dto);
}
