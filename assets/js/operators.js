/* Interactive visuals for the Kubernetes Operators page (ES5). */
(function () {
  "use strict";

  function forEach(list, fn) {
    Array.prototype.forEach.call(list, fn);
  }

  /* ---------- AWS EC2 Operator Interactive Simulator ---------- */
  function initEC2Simulator(root) {
    var k8sCol = root.querySelector('[data-col="k8s"]');
    var ctrlCol = root.querySelector('[data-col="ctrl"]');
    var awsCol = root.querySelector('[data-col="aws"]');

    var crNameEl = root.querySelector('[data-k8s="name"]');
    var crSpecTypeEl = root.querySelector('[data-k8s="spec-type"]');
    var crSpecRegionEl = root.querySelector('[data-k8s="spec-region"]');
    var crFinalizersEl = root.querySelector('[data-k8s="finalizers"]');
    var crDeletionEl = root.querySelector('[data-k8s="deletion-ts"]');
    var crStatusIdEl = root.querySelector('[data-k8s="status-id"]');
    var crStatusStateEl = root.querySelector('[data-k8s="status-state"]');
    var crStatusIpEl = root.querySelector('[data-k8s="status-ip"]');

    var ctrlActiveEl = root.querySelector('[data-ctrl="active"]');
    var ctrlQueueEl = root.querySelector('[data-ctrl="queue"]');
    var ctrlActionEl = root.querySelector('[data-ctrl="action"]');

    var awsIdEl = root.querySelector('[data-aws="id"]');
    var awsStateEl = root.querySelector('[data-aws="state"]');
    var awsIpEl = root.querySelector('[data-aws="ip"]');
    var awsCostEl = root.querySelector('[data-aws="cost"]');

    var stepCounterEl = root.querySelector('[data-role="step-counter"]');
    var progressBarEl = root.querySelector('[data-role="progress-bar"]');
    var captionEl = root.querySelector('[data-role="caption"]');

    var stepBtn = root.querySelector('[data-btn="step"]');
    var resetBtn = root.querySelector('[data-btn="reset"]');
    var driftBtn = root.querySelector('[data-btn="drift"]');
    var deleteBtn = root.querySelector('[data-btn="delete"]');

    if (!k8sCol || !ctrlCol || !awsCol || !stepBtn) return;

    // Stages:
    // 0: idle
    // 1: cr_applied (Reconcile 1 begins)
    // 2: finalizer_added (Reconcile 2 queued, Reconcile 1 continues)
    // 3: aws_provisioned (AWS RunInstances & Waiter)
    // 4: status_updated (Status.Update queues Reconcile 3, Reconcile 1 finishes)
    // 5: queue_drained (Reconcile 2 & 3 run, idempotent no-op, converged)
    // 6: drift_detected (AWS stopped out of band, reconcile syncs status)
    // 7: cr_deleted (DeletionTimestamp -> AWS Terminate -> Remove Finalizer -> Purged)
    var currentStage = 0;

    function renderState() {
      forEach([k8sCol, ctrlCol, awsCol], function (col) {
        if (col) col.classList.remove("active");
      });

      if (driftBtn) driftBtn.disabled = (currentStage !== 5);
      if (deleteBtn) deleteBtn.disabled = (currentStage === 0 || currentStage === 7);

      switch (currentStage) {
        case 0: // Idle
          if (stepCounterEl) stepCounterEl.textContent = "Step 0 of 5: Cluster Ready";
          if (progressBarEl) progressBarEl.style.width = "0%";
          stepBtn.textContent = "1. Apply EC2Instance CR";
          stepBtn.disabled = false;

          if (crNameEl) crNameEl.textContent = "—";
          if (crSpecTypeEl) crSpecTypeEl.textContent = "—";
          if (crSpecRegionEl) crSpecRegionEl.textContent = "—";
          if (crFinalizersEl) crFinalizersEl.innerHTML = '<span class="ec2-finalizer-tag none">[]</span>';
          if (crDeletionEl) crDeletionEl.textContent = "null";
          if (crStatusIdEl) crStatusIdEl.textContent = "—";
          if (crStatusStateEl) crStatusStateEl.innerHTML = '<span class="ec2-status-pill ec2-status-none">None</span>';
          if (crStatusIpEl) crStatusIpEl.textContent = "—";

          if (ctrlActiveEl) ctrlActiveEl.textContent = "Idle (Watching API)";
          if (ctrlQueueEl) ctrlQueueEl.textContent = "[] (0 items)";
          if (ctrlActionEl) ctrlActionEl.textContent = "Waiting for watch event...";

          if (awsIdEl) awsIdEl.textContent = "—";
          if (awsStateEl) awsStateEl.innerHTML = '<span class="ec2-status-pill ec2-status-none">No Instance</span>';
          if (awsIpEl) awsIpEl.textContent = "—";
          if (awsCostEl) awsCostEl.textContent = "$0.00 / hr";

          if (captionEl) captionEl.innerHTML = "Click <strong>&ldquo;1. Apply EC2Instance CR&rdquo;</strong> to submit <code>kubectl apply -f ec2instance.yaml</code> requesting a <code>t3.micro</code> VM in AWS <code>us-east-1</code>.";
          break;

        case 1: // CR Applied
          k8sCol.classList.add("active");
          ctrlCol.classList.add("active");
          if (stepCounterEl) stepCounterEl.textContent = "Step 1 of 5: CR Applied & Reconcile 1 Started";
          if (progressBarEl) progressBarEl.style.width = "20%";
          stepBtn.textContent = "2. Add Finalizer (r.Update)";
          stepBtn.disabled = false;

          if (crNameEl) crNameEl.textContent = "prod-server";
          if (crSpecTypeEl) crSpecTypeEl.textContent = "t3.micro";
          if (crSpecRegionEl) crSpecRegionEl.textContent = "us-east-1";
          if (crFinalizersEl) crFinalizersEl.innerHTML = '<span class="ec2-finalizer-tag none">[]</span>';
          if (crDeletionEl) crDeletionEl.textContent = "null";
          if (crStatusIdEl) crStatusIdEl.textContent = "—";
          if (crStatusStateEl) crStatusStateEl.innerHTML = '<span class="ec2-status-pill ec2-status-pending">Pending</span>';
          if (crStatusIpEl) crStatusIpEl.textContent = "—";

          if (ctrlActiveEl) ctrlActiveEl.textContent = "Reconcile #1 (In Flight)";
          if (ctrlQueueEl) ctrlQueueEl.textContent = '["default/prod-server"]';
          if (ctrlActionEl) ctrlActionEl.textContent = "r.Get() succeeded. Checking finalizers...";

          if (captionEl) captionEl.innerHTML = "<strong>CR Created in API server!</strong> Controller-runtime informer observed the new custom resource and enqueued <code>default/prod-server</code>. <strong>Reconcile #1</strong> began processing.";
          break;

        case 2: // Finalizer Added
          k8sCol.classList.add("active");
          ctrlCol.classList.add("active");
          if (stepCounterEl) stepCounterEl.textContent = "Step 2 of 5: Finalizer Added (Queues Reconcile 2)";
          if (progressBarEl) progressBarEl.style.width = "40%";
          stepBtn.textContent = "3. Call AWS RunInstances";
          stepBtn.disabled = false;

          if (crFinalizersEl) crFinalizersEl.innerHTML = '<span class="ec2-finalizer-tag">🔒 ec2instance.compute.cloud.com</span>';
          if (ctrlActiveEl) ctrlActiveEl.textContent = "Reconcile #1 (Calling AWS)";
          if (ctrlQueueEl) ctrlQueueEl.textContent = '["default/prod-server (Queued Reconcile 2)"]';
          if (ctrlActionEl) ctrlActionEl.textContent = "r.Update() added finalizer -> Watch event queued Reconcile 2!";

          if (captionEl) captionEl.innerHTML = "<strong>Cloud Safety First:</strong> Controller called <code>controllerutil.AddFinalizer</code> and <code>r.Update()</code>. This guarantees the object cannot be accidentally deleted from Kubernetes while cloud infrastructure exists. Notice: <code>r.Update()</code> emitted a watch event, queueing <strong>Reconcile #2</strong> &mdash; but controller-runtime serializes work by key, so Reconcile #1 continues!";
          break;

        case 3: // AWS RunInstances & Waiter
          ctrlCol.classList.add("active");
          awsCol.classList.add("active");
          if (stepCounterEl) stepCounterEl.textContent = "Step 3 of 5: AWS RunInstances & State Waiter";
          if (progressBarEl) progressBarEl.style.width = "60%";
          stepBtn.textContent = "4. Update Status (r.Status().Update)";
          stepBtn.disabled = false;

          if (ctrlActiveEl) ctrlActiveEl.textContent = "Reconcile #1 (AWS SDK v2)";
          if (ctrlActionEl) ctrlActionEl.textContent = "RunInstances() returned i-08a97b21c4ef. Waiting for 'running' state...";

          if (awsIdEl) awsIdEl.textContent = "i-08a97b21c4ef";
          if (awsStateEl) awsStateEl.innerHTML = '<span class="ec2-status-pill ec2-status-running">● Running</span>';
          if (awsIpEl) awsIpEl.textContent = "54.210.88.19";
          if (awsCostEl) awsCostEl.textContent = "$0.0104 / hr";

          if (captionEl) captionEl.innerHTML = "<strong>AWS SDK v2 in action:</strong> Reconciler called <code>ec2Client.RunInstances</code> with AMI, InstanceType, and Subnet. Then <code>ec2.NewInstanceRunningWaiter</code> polled AWS until the instance transitioned from <code>pending</code> to <code>running</code> and allocated public IP <code>54.210.88.19</code>.";
          break;

        case 4: // Status Updated
          k8sCol.classList.add("active");
          ctrlCol.classList.add("active");
          if (stepCounterEl) stepCounterEl.textContent = "Step 4 of 5: Status Updated (Queues Reconcile 3)";
          if (progressBarEl) progressBarEl.style.width = "80%";
          stepBtn.textContent = "5. Drain Queued Reconciles (2 & 3)";
          stepBtn.disabled = false;

          if (crStatusIdEl) crStatusIdEl.textContent = "i-08a97b21c4ef";
          if (crStatusStateEl) crStatusStateEl.innerHTML = '<span class="ec2-status-pill ec2-status-running">● Running</span>';
          if (crStatusIpEl) crStatusIpEl.textContent = "54.210.88.19";

          if (ctrlActiveEl) ctrlActiveEl.textContent = "Reconcile #1 Completed";
          if (ctrlQueueEl) ctrlQueueEl.textContent = '["Reconcile #2 (from finalizer)", "Reconcile #3 (from status)"]';
          if (ctrlActionEl) ctrlActionEl.textContent = "r.Status().Update() written. Reconcile #1 returns success!";

          if (captionEl) captionEl.innerHTML = "<strong>Status Subresource Updated:</strong> Reconcile #1 executed <code>r.Status().Update()</code>, recording AWS instance ID and IP. <code>kubectl get ec2instances</code> now shows healthy state! This status update emitted another watch event, queueing <strong>Reconcile #3</strong>.";
          break;

        case 5: // Queued Reconciles 2 & 3 drained (Idempotency)
          ctrlCol.classList.add("active");
          if (stepCounterEl) stepCounterEl.textContent = "Step 5 of 5: Fully Converged & Idempotent";
          if (progressBarEl) progressBarEl.style.width = "100%";
          stepBtn.textContent = "✓ Converged (All Loops Done)";
          stepBtn.disabled = true;

          if (ctrlActiveEl) ctrlActiveEl.textContent = "Idle (Waiting for events / 30s poll)";
          if (ctrlQueueEl) ctrlQueueEl.textContent = "[] (0 items)";
          if (ctrlActionEl) ctrlActionEl.textContent = "Reconcile #2 & #3 saw Status.InstanceID != '', checked AWS running, and no-oped cleanly.";

          if (captionEl) captionEl.innerHTML = "<strong>Level-Based Idempotency Proved:</strong> Reconcile #2 and #3 popped off the queue sequentially. Both inspected <code>Status.InstanceID != ''</code>, verified via <code>DescribeInstances</code> that AWS is running, and returned <code>ctrl.Result{RequeueAfter: 30s}</code> with 0 redundant creates. Now try <strong>&ldquo;Simulate Cloud Drift&rdquo;</strong> or <strong>&ldquo;Delete CR&rdquo;</strong>!";
          break;

        case 6: // Drift
          awsCol.classList.add("active");
          k8sCol.classList.add("active");
          if (stepCounterEl) stepCounterEl.textContent = "Drift Detected & Reconciled";
          if (progressBarEl) progressBarEl.style.width = "100%";
          stepBtn.textContent = "Drift Resolved";
          stepBtn.disabled = true;

          if (awsStateEl) awsStateEl.innerHTML = '<span class="ec2-status-pill ec2-status-stopped">■ Stopped</span>';
          if (awsCostEl) awsCostEl.textContent = "$0.00 / hr (Compute stopped)";

          if (crStatusStateEl) crStatusStateEl.innerHTML = '<span class="ec2-status-pill ec2-status-stopped">■ Stopped</span>';
          if (ctrlActiveEl) ctrlActiveEl.textContent = "Periodic Drift Poll Reconcile";
          if (ctrlActionEl) ctrlActionEl.textContent = "DescribeInstances detected state drifted from running to stopped. Updated status!";

          if (captionEl) captionEl.innerHTML = "<strong>Out-of-Band Cloud Drift Reconciled:</strong> Someone stopped the instance in the AWS Console. The operator's 30-second periodic reconcile ran <code>DescribeInstances</code>, observed the difference, and automatically corrected Kubernetes <code>.status.state</code> to <code>Stopped</code>.";
          break;

        case 7: // Deletion & Finalizer Cleanup
          k8sCol.classList.add("active");
          ctrlCol.classList.add("active");
          awsCol.classList.add("active");
          if (stepCounterEl) stepCounterEl.textContent = "Teardown Complete: Finalizer Stripped";
          if (progressBarEl) progressBarEl.style.width = "100%";
          stepBtn.textContent = "CR Deleted from etcd";
          stepBtn.disabled = true;

          if (crDeletionEl) crDeletionEl.innerHTML = '<span class="ec2-deletion-ts">2026-09-12T03:30:15Z</span>';
          if (crFinalizersEl) crFinalizersEl.innerHTML = '<span class="ec2-finalizer-tag none">[] (Removed)</span>';

          if (awsStateEl) awsStateEl.innerHTML = '<span class="ec2-status-pill ec2-status-terminated">✕ Terminated</span>';
          if (awsCostEl) awsCostEl.textContent = "$0.00 / hr (Cleaned)";

          if (ctrlActiveEl) ctrlActiveEl.textContent = "Teardown Reconcile";
          if (ctrlActionEl) ctrlActionEl.textContent = "TerminateInstances() confirmed by Terminated Waiter -> controllerutil.RemoveFinalizer() -> CR deleted!";

          if (captionEl) captionEl.innerHTML = "<strong>Safe Teardown via Finalizers:</strong> On <code>kubectl delete</code>, the API server set <code>deletionTimestamp</code>. The reconciler intercepted deletion, called AWS <code>TerminateInstances</code>, waited for AWS to confirm termination, and stripped the finalizer. Only then did Kubernetes remove the CR from etcd &mdash; <strong>zero orphaned cloud VMs, zero billing leaks!</strong>";
          break;
      }
    }

    stepBtn.addEventListener("click", function () {
      if (currentStage < 5) {
        currentStage++;
        renderState();
      }
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        currentStage = 0;
        renderState();
      });
    }

    if (driftBtn) {
      driftBtn.addEventListener("click", function () {
        if (currentStage === 5) {
          currentStage = 6;
          renderState();
        }
      });
    }

    if (deleteBtn) {
      deleteBtn.addEventListener("click", function () {
        currentStage = 7;
        renderState();
      });
    }

    renderState();
  }

  /* ---------- Reconcile Loop Single Field Visualizer ---------- */
  function initReconVisual(root) {
    var actualEl = root.querySelector('[data-role="actual-replicas"]');
    var loopIcon = root.querySelector(".recon-loop-icon");
    var driftBtn = root.querySelector('[data-role="drift"]');
    var reconcileBtn = root.querySelector('[data-role="reconcile"]');
    var caption = root.querySelector('[data-role="caption"]');

    if (!actualEl || !driftBtn || !reconcileBtn) return;

    var actual = "running";

    function render() {
      actualEl.textContent = actual;
      var matches = (actual === "running");
      actualEl.classList.toggle("drift", !matches);
      actualEl.classList.toggle("match", matches);
      reconcileBtn.disabled = matches;
      driftBtn.disabled = !matches;
    }

    driftBtn.addEventListener("click", function () {
      actual = "stopped";
      render();
      if (caption) {
        caption.innerHTML =
          "Someone stopped the EC2 instance in the AWS Management Console directly. " +
          "The actual AWS cloud state is now <strong>stopped</strong>, but the Kubernetes CR status still says <strong>running</strong>.";
      }
    });

    reconcileBtn.addEventListener("click", function () {
      if (loopIcon) {
        loopIcon.classList.remove("spin");
        void loopIcon.offsetWidth;
        loopIcon.classList.add("spin");
      }
      if (caption) caption.textContent = "Reconciling with AWS DescribeInstances API...";
      setTimeout(function () {
        actual = "running";
        render();
        if (caption) {
          caption.innerHTML =
            "The operator queries AWS <code>DescribeInstances</code>, detects the discrepancy, and re-converges the system. " +
            "This is level-based reconciliation: it re-evaluates current reality on every cycle, not an ephemeral event stream.";
        }
      }, 500);
    });

    render();
    if (caption) {
      caption.textContent = 'Click "Simulate manual drift" to simulate an out-of-band AWS console change, then "Reconcile" to watch the operator correct it.';
    }
  }

  /* ---------- Owner Tree Visualizer (In-Cluster GC vs Cloud Finalizer) ---------- */
  function initOwnerTreeVisual(root) {
    var parent = root.querySelector('[data-role="parent"]');
    var children = root.querySelectorAll('[data-role="child"]');
    var btn = root.querySelector('[data-role="delete"]');
    var resetBtn = root.querySelector('[data-role="reset"]');
    var caption = root.querySelector('[data-role="caption"]');
    var timers = [];

    if (!parent || !btn) return;

    function clearTimers() {
      forEach(timers, function (id) { clearTimeout(id); });
      timers = [];
    }

    if (resetBtn) {
      resetBtn.style.display = "none";
      resetBtn.addEventListener("click", function () {
        clearTimers();
        parent.classList.remove("gc-deleted");
        forEach(children, function (child) { child.classList.remove("gc-deleted"); });
        btn.disabled = false;
        resetBtn.style.display = "none";
        if (caption) caption.innerHTML = "Click &ldquo;Delete Parent Resource&rdquo; to see what the Kubernetes garbage collector does to in-cluster children.";
      });
    }

    btn.addEventListener("click", function () {
      clearTimers();
      btn.disabled = true;
      if (resetBtn) resetBtn.style.display = "inline-flex";
      parent.classList.add("gc-deleted");
      if (caption) caption.textContent = "Parent CR deleted. Kubernetes' garbage collector notices the owner reference is gone...";
      forEach(children, function (child, i) {
        timers.push(setTimeout(function () {
          child.classList.add("gc-deleted");
          if (i === children.length - 1 && caption) {
            caption.innerHTML =
              "Owned Kubernetes objects (ConfigMaps, Secrets, Pods) are cascade-deleted automatically by <code>kube-controller-manager</code>. " +
              "<strong>CRITICAL CONTRAST:</strong> External resources like AWS EC2 instances have no owner reference in K8s, so they <em>never</em> get deleted by GC &mdash; you MUST use a <strong>Finalizer</strong>!";
          }
        }, 300 + i * 300));
      });
    });
  }

  /* ---------- Admission Webhook Simulator ---------- */
  function initWebhookSimulator(root) {
    var scenarioBtns = root.querySelectorAll("[data-webhook-scenario]");
    var stageMutate = root.querySelector('[data-stage="mutate"]');
    var stageSchema = root.querySelector('[data-stage="schema"]');
    var stageValidate = root.querySelector('[data-stage="validate"]');
    var stageEtcd = root.querySelector('[data-stage="etcd"]');

    var inputPane = root.querySelector('[data-webhook-pane="input"]');
    var outputPane = root.querySelector('[data-webhook-pane="output"]');
    var banner = root.querySelector("[data-webhook-banner]");
    var caption = root.querySelector("[data-webhook-caption]");

    if (!stageMutate || !stageSchema || !stageValidate || !stageEtcd || !inputPane || !outputPane || !banner) return;

    var scenarios = {
      "defaulting": {
        inputYaml:
          "apiVersion: compute.cloud.com/v1\n" +
          "kind: Ec2Instance\n" +
          "metadata:\n" +
          "  name: web-server\n" +
          "spec:\n" +
          "  amiId: ami-0c55b159cbfafe1f0\n" +
          "  # region: <OMITTED>\n" +
          "  # instanceType: <OMITTED>\n" +
          "  # tags: <OMITTED>",
        outputYaml:
          "apiVersion: compute.cloud.com/v1\n" +
          "kind: Ec2Instance\n" +
          "metadata:\n" +
          "  name: web-server\n" +
          "spec:\n" +
          "  amiId: ami-0c55b159cbfafe1f0\n" +
          "  region: us-east-1              # ← INJECTED by Mutating Webhook\n" +
          "  instanceType: t3.micro         # ← INJECTED by Mutating Webhook\n" +
          "  tags:\n" +
          "    ManagedBy: Kubernetes-Operator # ← INJECTED\n" +
          "    Environment: Production        # ← INJECTED",
        mutateStatus: "Mutated (+4 fields)",
        mutateClass: "mutated",
        schemaStatus: "Valid",
        schemaClass: "passed",
        validateStatus: "Approved",
        validateClass: "passed",
        etcdStatus: "Saved (201)",
        etcdClass: "passed",
        bannerClass: "success",
        bannerText: "✓ HTTP 201 Created: Mutating Webhook injected default region, instanceType, and org tags. Validated and persisted to etcd!",
        captionText: "The <strong>Mutating Admission Webhook</strong> intercepted the incoming JSON payload, defaulted missing fields, and injected mandatory compliance tags before etcd persistence."
      },
      "immutable": {
        inputYaml:
          "# User runs: kubectl apply (Update existing CR)\n" +
          "apiVersion: compute.cloud.com/v1\n" +
          "kind: Ec2Instance\n" +
          "metadata:\n" +
          "  name: web-server\n" +
          "spec:\n" +
          "  amiId: ami-0c55b159cbfafe1f0\n" +
          "  instanceType: t3.micro\n" +
          "  region: eu-central-1 # ← ATTEMPTED CHANGE from us-east-1!",
        outputYaml:
          "Status: 422 Unprocessable Entity\n" +
          "Kind: Status (API Error)\n" +
          "Metadata: {}\n" +
          'Message: "Ec2Instance.compute.cloud.com \\"web-server\\" is invalid: \n' +
          "spec.region: Forbidden: region is immutable; recreate the \n" +
          'Ec2Instance to deploy in a different region"\n' +
          "Reason: Invalid\n" +
          "Details:\n" +
          "  Causes:\n" +
          "    - Field: spec.region\n" +
          "      Message: Forbidden: region is immutable",
        mutateStatus: "Passed",
        mutateClass: "passed",
        schemaStatus: "Valid",
        schemaClass: "passed",
        validateStatus: "Rejected (422)",
        validateClass: "rejected",
        etcdStatus: "Blocked",
        etcdClass: "rejected",
        bannerClass: "rejected",
        bannerText: "✕ HTTP 422 Unprocessable Entity: Validating Webhook rejected update! Field 'spec.region' is immutable.",
        captionText: "The <strong>Validating Admission Webhook</strong> compared <code>oldObj.Spec.Region</code> against <code>newObj.Spec.Region</code>, detected an impossible in-place cloud move, and rejected the write before etcd was touched."
      },
      "unsafe-delete": {
        inputYaml:
          "# User runs: kubectl delete ec2instance web-server\n" +
          "Verb: DELETE\n" +
          "Resource: ec2instances\n" +
          "Name: web-server\n" +
          "Namespace: default\n" +
          "Tags:\n" +
          "  Environment: Production\n" +
          "Annotations: {} # Missing compute.cloud.com/safe-to-delete!",
        outputYaml:
          "Status: 403 Forbidden\n" +
          "Kind: Status (API Error)\n" +
          'Message: "admission webhook \\"vec2instance.kb.io\\" denied the request: \n' +
          "cannot delete production instance without annotation \n" +
          "'compute.cloud.com/safe-to-delete: true'\"\n" +
          "Reason: Forbidden",
        mutateStatus: "Bypassed (DELETE)",
        mutateClass: "",
        schemaStatus: "Bypassed",
        schemaClass: "",
        validateStatus: "Denied (403)",
        validateClass: "rejected",
        etcdStatus: "Blocked",
        etcdClass: "rejected",
        bannerClass: "rejected",
        bannerText: "✕ HTTP 403 Forbidden: Validating Webhook prevented accidental production VM deletion!",
        captionText: "The <strong>Validating Admission Webhook</strong> intercepted <code>ValidateDelete</code>, checked the instance environment tag, and prevented accidental downtime because the safety annotation was missing."
      },
      "safe-delete": {
        inputYaml:
          "# User adds safety override annotation, then deletes:\n" +
          "metadata:\n" +
          "  name: web-server\n" +
          "  annotations:\n" +
          '    compute.cloud.com/safe-to-delete: "true"\n' +
          "spec:\n" +
          "  tags:\n" +
          "    Environment: Production",
        outputYaml:
          "HTTP/2.0 200 OK\n" +
          "Response: AdmissionReview\n" +
          "UID: 705ab7f0-638b-4b18-b223-35368a48b59a\n" +
          "Allowed: true\n" +
          "Status:\n" +
          "  Code: 200\n" +
          '  Message: "Deletion authorized by safety annotation"\n\n' +
          "# Kubernetes etcd stamps deletionTimestamp:\n" +
          'metadata.deletionTimestamp: "2026-09-12T03:45:00Z"',
        mutateStatus: "Bypassed (DELETE)",
        mutateClass: "",
        schemaStatus: "Bypassed",
        schemaClass: "",
        validateStatus: "Approved (200)",
        validateClass: "passed",
        etcdStatus: "Deleting",
        etcdClass: "passed",
        bannerClass: "success",
        bannerText: "✓ HTTP 200 OK: Validating Webhook verified safe-to-delete annotation. etcd set deletionTimestamp!",
        captionText: "Safety check passed: the webhook allowed the deletion request to reach etcd. The custom resource now receives <code>deletionTimestamp</code>, triggering the reconciler finalizer to terminate the AWS VM."
      }
    };

    function selectScenario(key) {
      var s = scenarios[key];
      if (!s) return;

      forEach(scenarioBtns, function (btn) {
        var on = btn.getAttribute("data-webhook-scenario") === key;
        btn.classList.toggle("is-on", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });

      forEach([stageMutate, stageSchema, stageValidate, stageEtcd], function (stage) {
        stage.classList.remove("active", "passed", "mutated", "rejected");
      });

      stageMutate.querySelector(".webhook-stage-status").textContent = s.mutateStatus;
      if (s.mutateClass) stageMutate.classList.add(s.mutateClass);

      stageSchema.querySelector(".webhook-stage-status").textContent = s.schemaStatus;
      if (s.schemaClass) stageSchema.classList.add(s.schemaClass);

      stageValidate.querySelector(".webhook-stage-status").textContent = s.validateStatus;
      if (s.validateClass) stageValidate.classList.add(s.validateClass);

      stageEtcd.querySelector(".webhook-stage-status").textContent = s.etcdStatus;
      if (s.etcdClass) stageEtcd.classList.add(s.etcdClass);

      inputPane.textContent = s.inputYaml;
      outputPane.textContent = s.outputYaml;

      banner.className = "webhook-decision-banner " + s.bannerClass;
      banner.textContent = s.bannerText;

      if (caption) caption.innerHTML = s.captionText;
    }

    forEach(scenarioBtns, function (btn) {
      btn.addEventListener("click", function () {
        selectScenario(btn.getAttribute("data-webhook-scenario"));
      });
    });

    selectScenario("defaulting");
  }

  function boot() {
    forEach(document.querySelectorAll('[data-viz="ec2-reconciler"]'), initEC2Simulator);
    forEach(document.querySelectorAll('[data-viz="webhook-simulator"]'), initWebhookSimulator);
    forEach(document.querySelectorAll('[data-viz="recon-loop"]'), initReconVisual);
    forEach(document.querySelectorAll('[data-viz="owner-tree"]'), initOwnerTreeVisual);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
