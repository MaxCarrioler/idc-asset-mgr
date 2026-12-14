import { useState, useEffect } from 'react'
import { Modal, Form, Input, InputNumber, Select, Button, Row, Col } from 'antd'
import { request, showError, showSuccess } from '../api'

export default function AccessoryFormDialog({ open, onClose, config, serverId, editingId, onSaved }) {
  const [form] = Form.useForm()
  const [saving, setSaving] = useState(false)

  // 检查当前配置是否有序列号字段
  const hasSerialNumberField = config.fields.some(f => f.key === 'serialNumber')

  const buildDefaultForm = (data = {}) => {
    const values = {}
    config.fields.forEach((field) => {
      let val = data[field.key]
      if (field.type === 'boolean') values[field.key] = val === true
      else if (field.type === 'number') values[field.key] = val ?? undefined
      else values[field.key] = val ?? ''
    })
    return values
  }

  useEffect(() => {
    if (!open) return
    form.resetFields()
    if (editingId) {
      request(`${config.apiPath}/${editingId}`).then((item) => {
        form.setFieldsValue(buildDefaultForm(item))
      }).catch((e) => showError(e))
    } else {
      form.setFieldsValue(buildDefaultForm())
    }
  }, [open, editingId, config])

  const collectBody = (values) => {
    const body = { serverId: Number(serverId) }
    config.fields.forEach((field) => {
      let val = values[field.key]
      if (field.type === 'number' && (val === undefined || val === '')) val = null
      body[field.key] = val
    })
    return body
  }

  const doSubmit = async (values) => {
    setSaving(true)
    try {
      const body = collectBody(values)
      if (editingId) {
        await request(`${config.apiPath}/${editingId}`, { method: 'PUT', body })
        showSuccess('更新成功')
      } else {
        await request(config.apiPath, { method: 'POST', body })
        showSuccess('新增成功')
      }
      onClose()
      onSaved?.()
    } catch (e) { showError(e) }
    finally { setSaving(false) }
  }

  const handleSubmit = async (values) => {
    // 仅在新增且有序列号字段时进行重复检查
    if (!editingId && hasSerialNumberField) {
      const serialNumber = values.serialNumber?.trim()
      if (serialNumber) {
        try {
          const exists = await request(
            `${config.apiPath}/check-serial?serverId=${serverId}&serialNumber=${encodeURIComponent(serialNumber)}`
          )
          if (exists) {
            Modal.confirm({
              title: '序列号重复',
              content: `序列号「${serialNumber}」在该服务器下已存在，是否仍要继续新增？`,
              okText: '继续新增',
              cancelText: '取消',
              onOk: () => doSubmit(values),
            })
            return
          }
        } catch (e) {
          showError(e)
          return
        }
      }
    }
    doSubmit(values)
  }

  return (
    <Modal title={editingId ? `编辑 ${config.title}` : `新增 ${config.title}`} open={open} onCancel={onClose} width={720} destroyOnClose
      footer={[<Button key="cancel" onClick={onClose}>取消</Button>,
        <Button key="save" type="primary" loading={saving} onClick={() => form.submit()}>保存</Button>]}>
      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <Row gutter={16}>
          {config.fields.map((field) => (
            <Col span={12} key={field.key}>
              <Form.Item
                label={field.label}
                name={field.key}
                rules={field.required ? [{ required: true, message: `请填写${field.label}` }] : []}
              >
                {field.type === 'boolean' ? (
                  <Select options={[{ label: '是', value: true }, { label: '否', value: false }]} />
                ) : field.type === 'number' ? (
                  <InputNumber step={field.step || 1} style={{ width: '100%' }} />
                ) : (
                  <Input />
                )}
              </Form.Item>
            </Col>
          ))}
        </Row>
      </Form>
    </Modal>
  )
}
