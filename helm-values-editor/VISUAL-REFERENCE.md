# Helm Values Editor - Visual Reference Guide

## Panel Layout Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                     IVIG Helm Values Editor                                 │
├──────────────────────┬──────────────────────────────────────────────────────┤
│                      │  IVIG / WebSphere Liberty              [📌] [✕]     │
│    PRODUCTS          ├──────────────────────────────────────────────────────┤
│    ├─ IVIG ✓         │  🎚️  DEPLOYMENT PROFILE                              │
│    ├─ IVD            │  ┌───────────────────────────────────────────────┐   │
│    ├─ Proxy          │  │ [⚪ Minimal - Basic setup    ]  [⚪ HA - Multi] │   │
│    ├─ Integrator     │  └───────────────────────────────────────────────┘   │
│    ├─ PostgreSQL     │  ████████████████████░░░░░░░░░░░░░░░░░░░░░░░░░░░   │
│    ├─ MQ             │  ✓ 100% Complete                                     │
│    └─ Auth Toolkit   │                                                      │
│                      │  ⚙️  CONFIGURATION                                   │
│    ARCHITECTURE      │  Replicas:  [     2       ]                          │
│    DIAGRAM           │  Resources: [ object 1Gi ] *                        │
│                      │  TLS:       [ enabled  ] *                           │
│    [Shows 7-node     │  Affinity:  [ strict   ] *                           │
│     graph with       │  Backup:    [ enabled  ] *                           │
│     interconnects]   │                                                      │
│                      │  🔗 APPLICABLE ENDPOINTS                             │
│                      │  ┌─────────────────────────────────────────────┐   │
│                      │  │ ✅ IVIG / Liberty (active)                   │   │
│                      │  │ [GET /api/ivig/config] [POST /api/ivig/...] │   │
│                      │  ├─────────────────────────────────────────────┤   │
│                      │  │ ⊘ IBM Verify Directory                       │   │
│                      │  │ [GET /api/ivd/topology] [...]              │   │
│                      │  ├─────────────────────────────────────────────┤   │
│                      │  │ ⊘ Proxy                                     │   │
│                      │  │ [GET /api/proxy/status] [...]              │   │
│                      │  └─────────────────────────────────────────────┘   │
│                      │                                                      │
│                      │  📄 YAML PREVIEW                                    │
│                      │  ┌─────────────────────────────────────────────┐   │
│                      │  │ ivig:                                        │   │
│                      │  │   replicas: 2                               │   │
│                      │  │   resources:                                │   │
│                      │  │     cpu: 1000m                             │   │
│                      │  │     memory: 1Gi                            │   │
│                      │  │   tls:                                      │   │
│                      │  │     enabled: true                          │   │
│                      │  │   affinity: strict                         │   │
│                      │  │   backup: enabled                          │   │
│                      │  └─────────────────────────────────────────────┘   │
│                      │                                                      │
│                      │        [Cancel]              [Save Changes]         │
│                      └──────────────────────────────────────────────────────┘
└──────────────────────────────────────────────────────────────────────────────┘
```

## Configuration Profile Colors

### Minimal Profile
```
┌─────────────────────────────────────┐
│ [⚪ Minimal - Basic setup          ] │  Button color: Light gray
│    └─ For dev/test environments    │  Hover: Light blue
│    └─ 2-3 required fields          │  Selected: Bold blue (#0043CE)
│    └─ Single instance configs      │
└─────────────────────────────────────┘
```

### High Availability Profile
```
┌─────────────────────────────────────┐
│ [⚪ HA - Multi-region/replicas    ] │  Button color: Light gray
│    └─ For production deployments   │  Hover: Light green
│    └─ 5-7 required fields          │  Selected: Bold green (#24A148)
│    └─ Fault-tolerant configs       │
└─────────────────────────────────────┘
```

## Completeness Indicator States

### Red State (Critical)
```
████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
20% Complete          ← Red text, red gradient bar, error styling
```

### Orange State (Warning)
```
████████████████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
75% Complete          ← Orange text, orange gradient bar, warning styling
```

### Green State (Complete)
```
████████████████████████████████████████████████████████████████████████████████████
✓ 100% Complete       ← Green text with checkmark, green gradient bar, success styling
```

## Required Field Styling

### Visual Indicators
```
Form Label:    "Replicas:" *
               └──────────────── Red asterisk
               
Input Field:   [     2       ]
               ▌────────────────── Blue left border (3px)
               └────────────────── Light blue background tint
               
Description:   Required for selected profile
```

### Form Group Structure
```
┌────────────────────────────────────┐
│ Replicas: *                        │  ← Label with red asterisk
├────────────────────────────────────┤
│ ▌[     2       ]                   │  ← Blue border, light background
├────────────────────────────────────┤
│ Number of pod replicas to deploy   │  ← Help text
└────────────────────────────────────┘
```

## Swimlane Styling

### Applicable Product (Selected)
```
╭────────────────────────────────────────────────────────╮
│ ▌ ✅ IVIG / WebSphere Liberty (Applicable)             │  ← Blue left accent
│ [GET /api/ivig/config] [POST /api/ivig/deploy] ...     │  ← Full opacity
│   Blue bg, blue text, fully visible                     │
╰────────────────────────────────────────────────────────╯
   100% opacity, active blue color scheme
```

### Non-Applicable Product
```
╭────────────────────────────────────────────────────────╮
│ ▌ ⊘ IBM Verify Directory Server (Not applicable)      │  ← Gray left accent
│ [GET /api/ivd/topology] [POST /api/ivd/replicate] ...  │  ← Reduced opacity
│   Gray bg, gray text, dimmed appearance                 │
╰────────────────────────────────────────────────────────╯
   60% opacity, gray color scheme
```

## HTTP Method Badge Colors

```
┌──────────────────────────────────────────────────────┐
│ GET Requests (Retrieve data)                         │
│ ▌[GET /api/resource]  ← Blue badge (#0043CE)        │
├──────────────────────────────────────────────────────┤
│ POST Requests (Create data)                          │
│ ▌[POST /api/resource] ← Green badge (#24A148)       │
├──────────────────────────────────────────────────────┤
│ PUT Requests (Update data)                           │
│ ▌[PUT /api/resource]  ← Orange badge (#F2B133)      │
├──────────────────────────────────────────────────────┤
│ DELETE Requests (Remove data)                        │
│ ▌[DELETE /api/resource] ← Red badge (#DA1E28)       │
└──────────────────────────────────────────────────────┘
```

## Light Theme Color Palette

```
Background Colors:
  Primary:    #fff        White (panel background)
  Secondary:  #f4f4f4     Light gray (sections)
  Tertiary:   #e8e8e8     Medium gray (hover states)
  
Text Colors:
  Primary:    #161616     Dark gray/black (main text)
  Secondary:  #525252     Medium gray (secondary text)
  
Interactive:
  Info:       #0043CE     IBM Blue (selected/active)
  Success:    #24A148     IBM Green (complete/success)
  Warning:    #FF832B     IBM Orange (warning/caution)
  Error:      #DA1E28     IBM Red (error/required)
  
Swimlane Colors:
  Active Bg:    #E6F2FF   Light blue (applicable)
  Active Bd:    #0043CE   Dark blue (left accent)
  Inactive Bg:  #E8E8E8   Light gray (not applicable)
  Inactive Bd:  #A8A8A8   Medium gray (dimmed accent)
```

## Dark Theme Color Palette

```
Background Colors:
  Primary:    #161616     Dark black (panel background)
  Secondary:  #262626     Very dark gray (sections)
  Tertiary:   #393939     Dark gray (hover states)
  
Text Colors:
  Primary:    #f4f4f4     Light gray/white (main text)
  Secondary:  #c6c6c6     Medium light gray (secondary)
  
Interactive:
  Info:       #0f62fe     Bright blue (selected/active)
  Success:    #42be65     Bright green (complete/success)
  Warning:    #ff932b     Bright orange (warning/caution)
  Error:      #ff5050     Bright red (error/required)
  
Swimlane Colors:
  Active Bg:    #0d3a66   Dark blue (applicable)
  Active Bd:    #0f62fe   Bright blue (left accent)
  Inactive Bg:  #393939   Dark gray (not applicable)
  Inactive Bd:  #525252   Medium gray (dimmed accent)
  
Code Preview:
  Background:   #0f0f0f   Almost black
  Text:         #f4f4f4   Light gray
```

## Responsive Behavior

### Desktop (> 1200px)
```
┌─────────────────────────────────────────────────────────┐
│  Diagram (70%)  │  Panel (30%)                           │
│                 │                                        │
│  [Shows grid]   │  [Full panel with all sections]        │
└─────────────────────────────────────────────────────────┘
```

### Tablet (768px - 1200px)
```
┌───────────────────────────────────────┐
│  Diagram (100%) + Panel overlay       │
│                                       │
│  [Shows grid with panel from right]   │
└───────────────────────────────────────┘
```

### Mobile (< 768px)
```
┌─────────────────────┐
│  Panel (Full width) │
│  [Stacked layout]   │
│  Form fields        │
│  Swimlanes          │
│  YAML preview       │
│  [Save/Cancel]      │
└─────────────────────┘
```

## Animation Reference

### Panel Slide-In
```
Closed:  ┌────────────────────────┐
         │                        │   Panel off-screen
         │      DIAGRAM           │
         │                        │
         └────────────────────────┘

Sliding: ┌──┐  ┌────────────────────┐
         │Pa│  │                    │   Panel sliding in
         │ne│  │      DIAGRAM       │   (300ms ease-out)
         │l │  │                    │
         └──┘  └────────────────────┘

Open:    ┌────────────────────┬──────────┐
         │                    │  Panel   │   Panel visible
         │      DIAGRAM       │  Content │
         │                    │          │
         └────────────────────┴──────────┘
```

### Profile Button Transition
```
Before click:  [ ⚪ Minimal ]  [ ⚪ HA ]     Hover effect:
               Gray outline   Gray outline    - Slight lift (+2px Y)
                                             - Blue border highlight
                                             - Shadow appears

After click:   [ 🔵 Minimal ]  [ ⚪ HA ]     Selected state:
               Blue fill      Gray outline   - Bold blue background
               White text     Gray text      - White text
               Dark shadow    Normal         - Enhanced shadow
```

## Keyboard Interaction Map

```
Key Combination   │  Action                │  Visual Feedback
─────────────────┼────────────────────────┼──────────────────────
ESC               │  Close panel           │  Slide-out animation
                  │                        │  Diagram returns focus
─────────────────┼────────────────────────┼──────────────────────
Ctrl+S / Cmd+S    │  Save configuration    │  "Saving..." text
                  │                        │  Button disabled
                  │                        │  Checkmark on success
─────────────────┼────────────────────────┼──────────────────────
Ctrl+P / Cmd+P    │  Toggle panel pin      │  Icon changes
                  │                        │  📌 → 📍
                  │                        │  Panel position fixed
─────────────────┼────────────────────────┼──────────────────────
Tab/Shift+Tab     │  Focus next/prev field │  Focus ring visible
                  │                        │  Blue outline
─────────────────┼────────────────────────┼──────────────────────
Enter             │  Submit form (if at    │  Triggers save
                  │  Save button)          │  behavior
```

---

**Note**: This visual reference reflects the design intent. Actual rendering depends on browser capabilities and CSS support for modern web standards.
