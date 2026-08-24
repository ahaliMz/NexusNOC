# Vendor Command Database

This database contains all vendor-specific commands for NexusNOC.

## Schema
```json
{
  "vendor": "string",
  "model_pattern": "regex",
  "feature": "string",
  "protocol": "ssh|snmp|api|http",
  "command": "string",
  "parser": "function",
  "description": "string"
}
```

## Vendors

### Cisco IOS/IOS XE

**Model Pattern:** `C[0-9]+|ASR|ISR|Nexus`

#### VLAN Management
```
feature: vlan
command: vlan {id}
         name {name}
parser: parse_vlan_cisco
```

#### Routing OSPF
```
feature: ospf
command: router ospf {process_id}
         network {network} {wildcard} area {area}
```

#### Firewall ACL
```
feature: firewall
command: access-list {id} permit {source} {dest}
         interface {interface}
         ip access-group {id} in
```

### MikroTik RouterOS

**Model Pattern:** `RB[0-9]+|hEX|CCR`

#### VLAN Management
```
feature: vlan
command: /interface vlan
         add vlan-id={id} name={name}
protocol: api
```

#### Queue Management
```
feature: queue
command: /queue simple
         add name={name} target={target} max-limit={limit}
```

#### Firewall Rules
```
feature: firewall
command: /ip firewall filter
         add chain=forward action=accept src-address={src} dst-address={dst}
```

### Juniper Junos

**Model Pattern:** `SRX|MX|EX|QFX`

#### VLAN Management
```
feature: vlan
command: set vlans {name} vlan-id {id}
         set interfaces {interface} unit 0 family ethernet-switching vlan members {name}
```

#### Routing OSPF
```
feature: ospf
command: set protocols ospf area {area} interface {interface}
```

### Fortinet FortiOS

**Model Pattern:** `FortiGate|FortiSwitch`

#### Firewall Policy
```
feature: firewall
command: config firewall policy
         edit {id}
         set srcintf {src}
         set dstintf {dst}
         set srcaddr {src_addr}
         set dstaddr {dst_addr}
         set action accept
```

### Huawei VRP

**Model Pattern:** `S[0-9]+|NetEngine`

#### VLAN Configuration
```
feature: vlan
command: vlan {id}
         name {name}
```

### Ubiquiti EdgeOS

**Model Pattern:** `EdgeRouter`

#### VLAN Configuration
```
feature: vlan
command: set interfaces ethernet eth0 vif {id} description {name}
```

### TP-Link Enterprise

**Model Pattern:** `ER[0-9]+|TL-ER`

#### VLAN Configuration
```
feature: vlan
command: vlan create vlan-id={id} name={name}
```

## Integration

### Adding New Vendor

1. Create vendor database entry
2. Add command mappings for each feature
3. Create parser for output
4. Test fingerprinting
5. Document in API

### Adding New Feature

1. Define schema for feature
2. Add commands for all supported vendors
3. Create UI wizard component
4. Add validation logic
5. Test deployment

## Dynamic Menu Generation

When device is detected:

```python
detected_vendor = "Cisco"
detected_model = "C9300"

available_features = database.query(
  vendor=detected_vendor,
  model_pattern=matches(detected_model)
)

# Returns: ["vlan", "ospf", "firewall", "bgp", "qos", ...]
```

UI then renders appropriate menu items and form fields.

## Future Expansion

- Additional vendors (Arista, Avaya, etc.)
- More advanced features (SD-WAN, MPLS)
- Backup/restore commands
- Rollback procedures
- Compliance checks
