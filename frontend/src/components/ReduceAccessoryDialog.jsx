import { useState, useEffect } from 'react'
import { Modal, Form, Input, Button, Descriptions } from 'antd'
import { request, showError, showSuccess } from '../api'

const { TextArea } = Input

export default function ReduceAccessoryDialog({ open, onClose, config, accessory, serverId, onReduced }) {
  const [form] = Form.useForm()
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    form.resetFields()
  }, [open, accessory])

  const handleSubmit = async (values) => {
    if (!accessory) return
    setSaving(true)
    try {
      await request(`${config.apiPath}/${accessory.id}/reduce`, {
        method: 'DELETE',
        body: JSON.stringify({ reason: values.reason || '' })
      })
      showSuccess('删减成功')
      onClose()
      onReduced?.()
    } catch (e) {
      showError(e)
    } finally {
      setSaving(false)
    }
  }

  // 构建配件摘要信息
  const getAccessorySummary = () => {
    if (!accessory || !config) return []
    return config.columns.slice(0, 4).map(col => ({
      label: col.label,
      value: accessory[col.key] ?? '-'
    }))
  }

  return (
    <Modal
      title={`删减 ${config?.title || '配件'}`}
      open={open}
      onCancel={onClose}
      width={600}
      destroyOnClose
      footer={[
        <Button key="cancel" onClick={onClose}>取消</Button>,
        <Button key="submit" type="primary" danger loading={saving} onClick={() => form.submit()}>确认删减</Button>
      ]}
    >
      {accessory && (
        <Descriptions column={2} size="small" style={{ marginBottom: 20 }} bordered>
          {getAccessorySummary().map((item, idx) => (
            <Descriptions.Item key={idx} label={item.label}>{item.value}</Descriptions.Item>
          ))}
        </Descriptions>
      )}
      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <Form.Item label="删减原因" name="reason">
          <TextArea rows={3} placeholder="请输入删减原因（可选）" />
        </Form.Item>
      </Form>
    </Modal>
  )
}
