package com.dcasset.accessory.service;

import com.dcasset.common.dto.SparePartDTO;
import com.dcasset.common.dto.SparePartSummaryDTO;
import com.dcasset.common.dto.SparePartTypeSummaryDTO;

import java.util.List;

public interface SparePartsService {

    List<SparePartSummaryDTO> getSummary();

    List<SparePartTypeSummaryDTO> getTypeSummaries();

    List<SparePartSummaryDTO> listByType(String accessoryType);

    List<SparePartDTO> listItemsByType(String accessoryType);

    List<SparePartDTO> listByCategory(Long categoryId);

    SparePartDTO getById(Long id);

    SparePartDTO create(SparePartDTO dto);

    SparePartDTO update(Long id, SparePartDTO dto);

    void delete(Long id);

    /** 查询指定服务器当前已出库的备件列表 */
    List<SparePartDTO> listByActiveServer(Long serverId);

    /** 查询指定服务器当前已出库的备件列表，按配件大类过滤 */
    List<SparePartDTO> listByActiveServerAndType(Long serverId, String accessoryType);
}
