# IVIG Helm Chart CI/CD Workflow

This document shows how to integrate IVIG Helm chart validation into your CI/CD pipeline.

## GitHub Actions Example

The repository includes a GitHub Actions workflow for automated validation on every push and pull request.

### Configuration File

Located at `.github/workflows/helm-validation.yml`

This workflow:
1. **Lints** the Helm chart
2. **Renders** templates with multiple test scenarios
3. **Validates** chart structure and content
4. **Checks** for hardcoded secrets
5. **Reports** results in the GitHub Actions UI

### Running Locally

To test the workflow locally before pushing:

```bash
# 1. Install dependencies
command -v helm >/dev/null || brew install helm  # macOS
command -v helm >/dev/null || choco install kubernetes-helm  # Windows

# 2. Run validation
make validate

# 3. Run full render test
make render

# 4. Check for issues
helm lint smarterkit/
```

### Pipeline Triggers

The workflow runs:
- ✅ On **push** to `main` or `develop` branches
- ✅ On **pull requests** to `main` or `develop` branches
- ✅ When **smarterkit/** or workflow file changes

Modify `.github/workflows/helm-validation.yml` to change triggers:

```yaml
on:
  push:
    branches:
      - main
      - develop
      - 'feature/*'  # Add feature branches
  pull_request:
    branches:
      - main
```

---

## GitLab CI Example

For GitLab repositories:

### Configuration File

Create `.gitlab-ci.yml` in repository root:

```yaml
stages:
  - validate
  - build
  - deploy

variables:
  HELM_VERSION: "3.18.0"

before_script:
  - helm repo add stable https://charts.helm.sh/stable

validate:helm:lint:
  stage: validate
  image: alpine/helm:${HELM_VERSION}
  script:
    - helm lint smarterkit/ -f smarterkit/values.yaml -f smarterkit/values-config.yaml
  only:
    - merge_requests
    - main
    - develop

validate:render:
  stage: validate
  image: alpine/helm:${HELM_VERSION}
  script:
    - helm template ivig smarterkit 
        -f smarterkit/values.yaml 
        -f smarterkit/values-config.yaml 
        --set-string LDAP_PASSWORD=test 
        --set-string DB_PASSWORD=test 
        > rendered.yaml
    - |
      if grep -q "{{" rendered.yaml; then
        echo "ERROR: Unrendered templates found"
        exit 1
      fi
  artifacts:
    paths:
      - rendered.yaml
    expire_in: 1 day
  only:
    - merge_requests
    - main
    - develop

build:docker:
  stage: build
  image: docker:latest
  services:
    - docker:dind
  script:
    - docker build -t $CI_REGISTRY_IMAGE:$CI_COMMIT_SHA -t $CI_REGISTRY_IMAGE:latest .
    - docker push $CI_REGISTRY_IMAGE:$CI_COMMIT_SHA
  only:
    - main
    - tags

deploy:staging:
  stage: deploy
  image: alpine/helm:${HELM_VERSION}
  script:
    - helm upgrade --install ivig smarterkit
        -f smarterkit/values.yaml
        -f smarterkit/values-config.yaml
        -f values-staging.yaml
        --set-string LDAP_PASSWORD=$LDAP_PASSWORD_STAGING
        --set-string DB_PASSWORD=$DB_PASSWORD_STAGING
        --namespace ivig-staging
        --create-namespace
  environment:
    name: staging
  only:
    - develop

deploy:production:
  stage: deploy
  image: alpine/helm:${HELM_VERSION}
  script:
    - helm upgrade --install ivig smarterkit
        -f smarterkit/values.yaml
        -f smarterkit/values-config.yaml
        -f values-production.yaml
        --set-string LDAP_PASSWORD=$LDAP_PASSWORD_PROD
        --set-string DB_PASSWORD=$DB_PASSWORD_PROD
        --namespace ivig-production
        --create-namespace
  environment:
    name: production
  when: manual  # Require manual approval
  only:
    - main
    - tags
```

---

## Jenkins Pipeline Example

For Jenkins CI/CD:

### Jenkinsfile

```groovy
pipeline {
    agent any

    parameters {
        choice(name: 'ENVIRONMENT', choices: ['dev', 'staging', 'production'], description: 'Target environment')
        booleanParam(name: 'SKIP_VALIDATION', defaultValue: false, description: 'Skip validation checks')
        booleanParam(name: 'DRY_RUN', defaultValue: true, description: 'Dry-run deployment')
    }

    environment {
        HELM_VERSION = '3.18.0'
        DOCKER_REGISTRY = credentials('docker-registry-url')
        KUBECONFIG = credentials('kubeconfig-${ENVIRONMENT}')
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    env.GIT_COMMIT_MSG = sh(
                        script: "git log -1 --pretty=%B",
                        returnStdout: true
                    ).trim()
                }
            }
        }

        stage('Validation') {
            when {
                expression { return !params.SKIP_VALIDATION }
            }
            steps {
                script {
                    echo "Validating Helm chart..."
                    sh '''
                        helm lint smarterkit/ \
                            -f smarterkit/values.yaml \
                            -f smarterkit/values-config.yaml
                    '''
                }
            }
        }

        stage('Render Templates') {
            steps {
                script {
                    echo "Rendering templates for ${ENVIRONMENT}..."
                    sh '''
                        RENDER_FILE="rendered-${ENVIRONMENT}.yaml"
                        helm template ivig smarterkit \
                            -f smarterkit/values.yaml \
                            -f smarterkit/values-config.yaml \
                            -f values-${ENVIRONMENT}.yaml \
                            -n ivig \
                            > "${RENDER_FILE}"
                        
                        # Validate rendered output
                        if grep -q "{{" "${RENDER_FILE}"; then
                            echo "ERROR: Unrendered templates found"
                            exit 1
                        fi
                        
                        echo "✓ Successfully rendered to ${RENDER_FILE}"
                    '''
                }
            }
        }

        stage('Security Scan') {
            steps {
                script {
                    echo "Scanning for hardcoded secrets..."
                    sh '''
                        RENDER_FILE="rendered-${ENVIRONMENT}.yaml"
                        
                        # Check for hardcoded passwords
                        if grep -q "password.*=" "${RENDER_FILE}" | grep -v "{{" | grep -v "#"; then
                            echo "⚠ WARNING: Potential hardcoded credentials found"
                        else
                            echo "✓ No obvious hardcoded secrets"
                        fi
                    '''
                }
            }
        }

        stage('Deploy') {
            when {
                expression { return !params.DRY_RUN }
            }
            steps {
                script {
                    echo "Deploying to ${ENVIRONMENT}..."
                    timeout(time: 10, unit: 'MINUTES') {
                        sh '''
                            helm upgrade --install ivig smarterkit \
                                -f smarterkit/values.yaml \
                                -f smarterkit/values-config.yaml \
                                -f values-${ENVIRONMENT}.yaml \
                                --set-string LDAP_PASSWORD="${LDAP_PASSWORD}" \
                                --set-string DB_PASSWORD="${DB_PASSWORD}" \
                                -n ivig \
                                --create-namespace
                            
                            # Wait for deployment
                            kubectl rollout status deployment/isvgim -n ivig
                        '''
                    }
                }
            }
        }

        stage('Verify') {
            when {
                expression { return !params.DRY_RUN }
            }
            steps {
                script {
                    echo "Verifying deployment..."
                    sh '''
                        # Wait for pods
                        kubectl wait --for=condition=ready pod \
                            -l app=isvgim \
                            -n ivig \
                            --timeout=300s || true
                        
                        # Show status
                        kubectl get pods -n ivig
                        kubectl get deployments -n ivig
                    '''
                }
            }
        }
    }

    post {
        always {
            // Archive rendered manifests
            archiveArtifacts artifacts: 'rendered-*.yaml', allowEmptyArchive: true
        }
        success {
            echo "✓ Pipeline completed successfully"
        }
        failure {
            echo "❌ Pipeline failed"
            // Send notification (Slack, email, etc.)
        }
    }
}
```

### Triggering Jenkins Pipeline

```bash
# Manual trigger
curl -X POST \
  -u jenkins-user:jenkins-token \
  "https://jenkins.example.com/job/ivig-helm-deploy/buildWithParameters?ENVIRONMENT=staging&DRY_RUN=true"

# From Git webhook (configure in Jenkins)
# - GitHub: Webhook URL: https://jenkins.example.com/github-webhook/
# - GitLab: Webhook URL: https://jenkins.example.com/project/my-project
```

---

## ArgoCD / GitOps Example

For continuous GitOps deployment:

### ArgoCD Application

```yaml
# argocd/application-ivig.yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: ivig
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://github.com/ParseANull/ivig-declarative-deployment.git
    path: smarterkit
    targetRevision: main
    helm:
      releaseName: ivig
      values: |
        global:
          namespace: ivig
        general:
          install:
            deployDb: false  # Use external Aurora
        database:
          host: "mydb.xxxxxx.us-east-1.rds.amazonaws.com"
          db:
            security:
              protocol: ssl
              sslMode: require
      valueFiles:
        - values.yaml
        - values-config.yaml
      parameters:
        - name: database.password
          value: $DB_PASSWORD  # From secret
        - name: services.isvd.config.adminPassword
          value: $LDAP_PASSWORD  # From secret

  destination:
    server: https://kubernetes.default.svc
    namespace: ivig
    
  syncPolicy:
    automated:
      prune: true  # Delete resources not in Git
      selfHeal: true  # Resync if cluster state drifts
    syncOptions:
      - CreateNamespace=true  # Create namespace if needed
    retry:
      limit: 5
      backoff:
        duration: 5s
        factor: 2
        maxDuration: 3m

  revisionHistoryLimit: 10  # Keep last 10 revisions for rollback
```

### Deploy ArgoCD Application

```bash
# Install ArgoCD application
kubectl apply -f argocd/application-ivig.yaml

# Monitor sync status
argocd app get ivig
argocd app watch ivig

# Manual sync (if needed)
argocd app sync ivig

# Rollback to previous version
argocd app rollback ivig 2  # Revision 2
```

---

## Best Practices for CI/CD

### 1. Secret Management

**Don't commit secrets to Git!** Use external secret management:

```bash
# GitHub Actions
- Store secrets in GitHub Settings > Secrets and variables > Actions
- Reference as: ${{ secrets.DB_PASSWORD }}

# GitLab CI
- Store in GitLab UI: Settings > CI/CD > Variables
- Reference as: $DB_PASSWORD

# Jenkins
- Use Jenkins Credentials plugin
- Reference as: ${DB_PASSWORD}

# ArgoCD
- Store in Sealed Secrets or External Secrets Operator
- Reference in Application spec
```

### 2. Validation Before Deployment

Always validate before applying:

```bash
# 1. Lint chart
helm lint smarterkit/

# 2. Validate rendering
helm template ivig smarterkit > rendered.yaml
grep "{{" rendered.yaml  # Should be empty

# 3. Check for secrets
grep -i "password" rendered.yaml | grep -v "#"  # Should be empty
```

### 3. Staged Deployments

```
dev → staging → production
```

**Example**:
- Automatic deployment to `dev` on every push
- Automatic deployment to `staging` on release branch
- Manual approval required for `production` deployment

### 4. Monitoring and Alerts

After deployment, monitor health:

```bash
# Check pod status
kubectl get pods -n ivig

# Check events
kubectl get events -n ivig --sort-by='.lastTimestamp'

# Monitor resource usage
kubectl top pod -n ivig

# Alert on failures
# - Pod CrashLoopBackOff
# - Deployment replicas not ready
# - PVC Pending
```

### 5. Rollback Strategy

```bash
# Keep manifests versioned
git tag v1.0.0  # Tag releases

# Quick rollback with ArgoCD
argocd app rollback ivig 2  # Return to revision 2

# Or revert Git commit
git revert <bad-commit>
git push
# ArgoCD syncs automatically
```

---

## Testing Strategies

### Unit Tests

Test individual Helm templates:

```bash
helm template ivig smarterkit \
  -f smarterkit/values.yaml \
  --show-only templates/ldap/206-deployment-isvdproxy.yaml | \
  grep -q "kind: Deployment" && echo "✓ Proxy deployment renders"
```

### Integration Tests

Render full chart and validate:

```bash
helm template ivig smarterkit \
  -f smarterkit/values.yaml \
  -f values-test.yaml | \
  kubectl apply --dry-run=client -f -
```

### End-to-End Tests

Deploy to test cluster and validate:

```bash
# 1. Deploy
helm install ivig smarterkit -n ivig --create-namespace

# 2. Wait for readiness
kubectl wait --for=condition=ready pod -l app=isvgim -n ivig --timeout=300s

# 3. Test connectivity
kubectl run -it test --image=alpine --restart=Never -- \
  wget -O - http://isvgim:9080/

# 4. Cleanup
helm uninstall ivig -n ivig
kubectl delete namespace ivig
```

---

## Troubleshooting CI/CD

### "helm not found"

Install in pipeline:

```bash
# GitHub Actions
- uses: azure/setup-helm@v4
  with:
    version: 'v3.18.0'

# GitLab CI
image: alpine/helm:3.18.0

# Jenkins
sh 'curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash'
```

### "Cannot authenticate to registry"

Pass registry credentials:

```bash
# GitHub Actions
helm install ... --username ${{ secrets.REGISTRY_USER }} --password ${{ secrets.REGISTRY_PASSWORD }}

# GitLab CI
helm install ... --username ${REGISTRY_USER} --password ${REGISTRY_PASSWORD}
```

### "Deployment timeout"

Increase timeout or check pod readiness:

```bash
# Increase timeout
helm install ... --wait --timeout 10m

# Check readiness probes
kubectl describe pod <pod-name> -n ivig | grep -A 5 "Readiness"
```

---

## Documentation

- Complete validation: [DEPLOYMENT-GUIDE.md](../docs/DEPLOYMENT-GUIDE.md)
- Troubleshooting: [TROUBLESHOOTING-TIPS.md](../docs/TROUBLESHOOTING-TIPS.md)
- Makefile targets: `make help`

---

**Last Updated**: 2024-11-28  
**Helm**: 3.18+  
**Kubernetes**: 1.24+
